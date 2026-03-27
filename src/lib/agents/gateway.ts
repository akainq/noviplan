import { db } from '@/db';
import { eq, and, asc } from 'drizzle-orm';
import { ideaTasks, ideaArtifacts, ideaComments, agentConfigs, tasks, projects, users, comments, columns } from '@/db/schema';
import { getSkill } from './registry';
import { createToolAdapter, loadIdeaForAgent } from './tool-adapter';
import { registerManagerCoreSkills } from './manager-core';
import { registerMarketingSkills } from './marketing-core';
import {
  hasProviderApiKey,
  resolveProviderFromConfig,
  runLlmAgent,
} from './llm-router';
import { resolveProviderTools } from './tool-resolver';
import { resolveWorkspaceLlmProvider } from './provider-selection';
import { getProjectArtifactsContext } from './project-context';
import { getWorkspaceEnvMap } from '@/lib/workspace-env';

let initialized = false;

function ensureSkillsRegistered() {
  if (initialized) return;
  registerManagerCoreSkills();
  registerMarketingSkills();
  initialized = true;
}

const runningTasks = new Set<string>();

async function setIdeaAgentStatus(
  taskId: string,
  ideaId: string,
  status: 'idle' | 'estimating' | 'queued' | 'running' | 'done' | 'failed',
  result?: string | null,
) {
  const update: Record<string, unknown> = {
    agentStatus: status,
    updatedAt: new Date(),
  };
  if (result !== undefined) {
    update.agentResult = result;
  }
  await db
    .update(ideaTasks)
    .set(update)
    .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)));
}

async function setProjectTaskAgentStatus(
  taskId: string,
  status: string,
  result?: string | null,
) {
  const update: Record<string, unknown> = {
    agentStatus: status,
    updatedAt: new Date(),
  };
  if (result !== undefined) {
    update.agentResult = result;
  }
  await db.update(tasks).set(update).where(eq(tasks.id, taskId));
}

async function loadArtifactRevisionContext(ideaId: string, artifactId: string) {
  const [artifact] = await db
    .select({
      id: ideaArtifacts.id,
      title: ideaArtifacts.title,
      content: ideaArtifacts.content,
      artifactType: ideaArtifacts.artifactType,
    })
    .from(ideaArtifacts)
    .where(and(eq(ideaArtifacts.id, artifactId), eq(ideaArtifacts.ideaId, ideaId)))
    .limit(1);

  if (!artifact) return null;

  const commentRows = await db
    .select({
      content: ideaComments.content,
      authorType: ideaComments.authorType,
      authorName: users.name,
      createdAt: ideaComments.createdAt,
    })
    .from(ideaComments)
    .leftJoin(users, eq(ideaComments.authorId, users.id))
    .where(
      and(
        eq(ideaComments.ideaId, ideaId),
        eq(ideaComments.ideaArtifactId, artifactId),
      ),
    )
    .orderBy(asc(ideaComments.createdAt));

  return { artifact, comments: commentRows };
}

export async function runAgentTask(opts: {
  taskId: string;
  ideaId: string;
  userId: string;
  skillId: string;
  taskTitle: string;
  taskDescription: string | null;
  targetArtifactId?: string | null;
}): Promise<void> {
  ensureSkillsRegistered();

  const { taskId, ideaId, userId, skillId, taskTitle, taskDescription, targetArtifactId } = opts;

  if (runningTasks.has(taskId)) return;
  runningTasks.add(taskId);

  try {
    const skill = getSkill(skillId);
    if (!skill) {
      await setIdeaAgentStatus(taskId, ideaId, 'failed', `Unknown skill: ${skillId}`);
      return;
    }

    await setIdeaAgentStatus(taskId, ideaId, 'running');

    const idea = await loadIdeaForAgent(ideaId);
    if (!idea) {
      await setIdeaAgentStatus(taskId, ideaId, 'failed', 'Idea not found');
      return;
    }

    const toolAdapter = createToolAdapter({
      ideaId,
      taskId,
      userId,
      workspaceId: idea.workspaceId,
    });

    const [agentConfig] = await db
      .select()
      .from(agentConfigs)
      .where(
        and(
          eq(agentConfigs.workspaceId, idea.workspaceId),
          eq(agentConfigs.skillId, skillId),
        ),
      )
      .limit(1);

    const provider = resolveProviderFromConfig(agentConfig?.llmProvider);
    const configuredModel = agentConfig?.llmModel ?? undefined;
    const isRevise = skillId === 'manager.core.revise' && !!targetArtifactId;
    const workspaceEnv = await getWorkspaceEnvMap(idea.workspaceId);

    const supportsInternalFunctions =
      provider === 'anthropic' || provider === 'google' || provider === 'deepseek';
    if (isRevise && supportsInternalFunctions && hasProviderApiKey(provider)) {
      const revisionCtx = await loadArtifactRevisionContext(ideaId, targetArtifactId);
      if (!revisionCtx) {
        await setIdeaAgentStatus(taskId, ideaId, 'failed', 'Target artifact not found');
        return;
      }

      const { artifact, comments } = revisionCtx;

      const commentsBlock = comments.length > 0
        ? comments.map((c) => {
            const author = c.authorType === 'agent' ? 'Agent' : (c.authorName ?? 'User');
            return `**${author}**: ${c.content}`;
          }).join('\n\n')
        : '(no comments)';

      const systemPrompt = [
        'You are an expert editor and content specialist. Your task is to revise an existing artifact based on user feedback.',
        'Read the current artifact content and the feedback comments carefully, then produce an improved version.',
        'Use the updateIdeaArtifact tool to save your revised content. Preserve the artifact\'s original purpose and type.',
        'After updating, briefly summarize what changes you made.',
      ].join(' ');

      const userMessage = [
        `# Revision Request`,
        '',
        `## Idea: ${idea.title}`,
        idea.description ? `Description: ${idea.description}` : '',
        '',
        `## Artifact to Revise: ${artifact.title}`,
        `Type: ${artifact.artifactType ?? 'other'}`,
        `ID: ${artifact.id}`,
        '',
        '### Current Content',
        artifact.content,
        '',
        '### Feedback & Comments',
        commentsBlock,
        '',
        taskDescription ? `### Additional Instructions\n${taskDescription}` : '',
      ].filter(Boolean).join('\n');

      const result = await runLlmAgent({
        provider,
        systemPrompt,
        userMessage,
        claudeTools: [],
        useGoogleSearch: false,
        internalFunctions: ['updateIdeaArtifact', 'addIdeaComment'],
        toolAdapter,
        workspaceEnv,
        model: configuredModel,
      });

      await setIdeaAgentStatus(taskId, ideaId, 'done', result);

      await db
        .update(ideaTasks)
        .set({ status: 'done', updatedAt: new Date() })
        .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)));
      return;
    }

    const functions = agentConfig?.functions ?? [];
    const internalFunctions = functions.filter((f) => !f.startsWith('claude:') && !f.startsWith('gemini:'));
    const providerTools = resolveProviderTools(provider, functions);
    if (providerTools.warnings.length > 0) {
      console.warn(
        `[gateway][idea-task] tool routing warnings for ${skillId}: ${providerTools.warnings.join('; ')}`,
      );
    }
    const hasProviderTools =
      provider === 'google'
        ? providerTools.useGoogleSearch
        : providerTools.claudeTools.length > 0;
    const hasAgentRuntime = hasProviderTools && hasProviderApiKey(provider);

    let result: string;

    if (hasAgentRuntime) {
      const systemPrompt = agentConfig?.systemPrompt
        || `You are "${skill.name}" — ${skill.description}. Help the user with their task.`;

      const contextParts = [
        `# Task: ${taskTitle}`,
        taskDescription ? `\n## Instructions\n${taskDescription}` : '',
        `\n## Idea: ${idea.title}`,
        idea.description ? `\nDescription: ${idea.description}` : '',
        idea.goalText ? `\nGoal: ${idea.goalText}` : '',
        idea.status ? `\nStatus: ${idea.status}` : '',
      ];

      result = await runLlmAgent({
        provider,
        systemPrompt,
        userMessage: contextParts.filter(Boolean).join('\n'),
        claudeTools: providerTools.claudeTools,
        useGoogleSearch: providerTools.useGoogleSearch,
        internalFunctions,
        toolAdapter,
        workspaceEnv,
        model: configuredModel,
      });
    } else {
      result = await skill.execute({
        ideaId,
        taskId,
        userId,
        workspaceId: idea.workspaceId,
        idea: {
          title: idea.title,
          description: idea.description,
          goalText: idea.goalText,
          status: idea.status,
        },
        taskTitle,
        taskDescription,
        tools: toolAdapter,
        targetArtifactId,
      });
    }

    await setIdeaAgentStatus(taskId, ideaId, 'done', result);

    await db
      .update(ideaTasks)
      .set({ status: 'done', updatedAt: new Date() })
      .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await setIdeaAgentStatus(taskId, ideaId, 'failed', `Error: ${message}`);
  } finally {
    runningTasks.delete(taskId);
  }
}

export async function runProjectAgentTask(opts: {
  taskId: string;
  projectId: string;
  userId: string;
  skillId: string;
  taskTitle: string;
  taskDescription: string | null;
}): Promise<void> {
  ensureSkillsRegistered();

  const { taskId, projectId, userId, skillId, taskTitle, taskDescription } = opts;

  if (runningTasks.has(taskId)) return;
  runningTasks.add(taskId);

  try {
    const skill = getSkill(skillId);
    if (!skill) {
      await setProjectTaskAgentStatus(taskId, 'failed', `Unknown skill: ${skillId}`);
      return;
    }

    await setProjectTaskAgentStatus(taskId, 'running');

    const [project] = await db
      .select({
        id: projects.id,
        workspaceId: projects.workspaceId,
        name: projects.name,
        description: projects.description,
      })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) {
      await setProjectTaskAgentStatus(taskId, 'failed', 'Project not found');
      return;
    }

    const toolAdapter = createToolAdapter({
      ideaId: '',
      taskId,
      userId,
      workspaceId: project.workspaceId,
      projectId,
    });

    const [agentConfig] = await db
      .select()
      .from(agentConfigs)
      .where(
        and(
          eq(agentConfigs.workspaceId, project.workspaceId),
          eq(agentConfigs.skillId, skillId),
        ),
      )
      .limit(1);

    const provider = resolveProviderFromConfig(agentConfig?.llmProvider);
    const configuredModel = agentConfig?.llmModel ?? undefined;
    const functions = agentConfig?.functions ?? [];
    const internalFunctions = functions.filter((f) => !f.startsWith('claude:') && !f.startsWith('gemini:'));
    const providerTools = resolveProviderTools(provider, functions);
    if (providerTools.warnings.length > 0) {
      console.warn(
        `[gateway][project-task] tool routing warnings for ${skillId}: ${providerTools.warnings.join('; ')}`,
      );
    }
    const hasProviderTools =
      provider === 'google'
        ? providerTools.useGoogleSearch
        : providerTools.claudeTools.length > 0;
    const hasAgentRuntime =
      (hasProviderTools || skillId.startsWith('marketing.')) &&
      hasProviderApiKey(provider);

    const artifactsContext = await getProjectArtifactsContext(projectId);
    const workspaceEnv = await getWorkspaceEnvMap(project.workspaceId);

    let result: string;

    if (hasAgentRuntime && !skillId.startsWith('marketing.')) {
      const basePrompt = agentConfig?.systemPrompt
        || `You are "${skill.name}" — ${skill.description}. Help the user with their task.`;
      const systemPrompt = artifactsContext
        ? `${basePrompt}\n\n${artifactsContext}`
        : basePrompt;

      const contextParts = [
        `# Task: ${taskTitle}`,
        taskDescription ? `\n## Instructions\n${taskDescription}` : '',
        `\n## Project: ${project.name}`,
        project.description ? `\nDescription: ${project.description}` : '',
      ];

      result = await runLlmAgent({
        provider,
        systemPrompt,
        userMessage: contextParts.filter(Boolean).join('\n'),
        claudeTools: providerTools.claudeTools,
        useGoogleSearch: providerTools.useGoogleSearch,
        internalFunctions,
        toolAdapter,
        workspaceEnv,
        model: configuredModel,
      });
    } else {
      result = await skill.execute({
        ideaId: '',
        taskId,
        userId,
        workspaceId: project.workspaceId,
        idea: {
          title: project.name,
          description: project.description,
          goalText: null,
          status: null,
        },
        taskTitle,
        taskDescription,
        tools: toolAdapter,
      });
    }

    await setProjectTaskAgentStatus(taskId, 'done', result);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await setProjectTaskAgentStatus(taskId, 'failed', `Error: ${message}`);
  } finally {
    runningTasks.delete(taskId);
  }
}

const runningComments = new Set<string>();

export function isAgentCommentRunning(taskId: string): boolean {
  return runningComments.has(taskId);
}

export async function runAgentComment(opts: {
  taskId: string;
  projectId: string;
  userId: string;
  userMessage: string;
}): Promise<void> {
  const { taskId, projectId, userId, userMessage } = opts;

  if (runningComments.has(taskId)) return;
  runningComments.add(taskId);

  try {
    const [task] = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        columnId: tasks.columnId,
      })
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1);

    if (!task) return;

    const [column] = await db
      .select({ name: columns.name, columnType: columns.columnType })
      .from(columns)
      .where(eq(columns.id, task.columnId))
      .limit(1);

    const [project] = await db
      .select({ name: projects.name, description: projects.description, workspaceId: projects.workspaceId })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    const provider = project
      ? await resolveWorkspaceLlmProvider(project.workspaceId)
      : 'anthropic';

    if (!hasProviderApiKey(provider)) {
      const missingKeyMessage =
        provider === 'google'
          ? 'GEMINI_API_KEY is not configured. Cannot process agent requests.'
          : provider === 'groq'
            ? 'GROQ_API_KEY is not configured. Cannot process agent requests.'
            : provider === 'deepseek'
              ? 'DEEPSEEK_API_KEY is not configured. Cannot process agent requests.'
            : provider === 'replicate'
              ? 'REPLICATE_API_TOKEN is not configured. Cannot process agent requests.'
              : 'ANTHROPIC_API_KEY is not configured. Cannot process agent requests.';
      await db.insert(comments).values({
        taskId,
        authorId: userId,
        authorType: 'agent',
        content: missingKeyMessage,
      });
      return;
    }

    const existingComments = await db
      .select({
        content: comments.content,
        authorType: comments.authorType,
        authorName: users.name,
        createdAt: comments.createdAt,
      })
      .from(comments)
      .leftJoin(users, eq(comments.authorId, users.id))
      .where(eq(comments.taskId, taskId))
      .orderBy(asc(comments.createdAt));

    const commentsBlock = existingComments.length > 0
      ? existingComments.map((c) => {
          const author = c.authorType === 'agent' ? 'AI Assistant' : (c.authorName ?? 'User');
          return `**${author}**: ${c.content}`;
        }).join('\n\n')
      : '';

    const systemPrompt = [
      'You are an AI assistant integrated into a project management tool.',
      'You help team members with their tasks by answering questions, providing suggestions, and offering analysis.',
      'Be concise, practical, and helpful. Respond in the same language the user writes in.',
      'You have context about the task, project, and previous comments.',
    ].join(' ');

    const contextParts = [
      `# Project: ${project?.name ?? 'Unknown'}`,
      project?.description ? `Description: ${project.description}` : '',
      '',
      `# Task: ${task.title}`,
      `Status: ${column?.name ?? 'Unknown'} (${column?.columnType ?? 'unknown'})`,
      task.description ? `\nDescription:\n${task.description}` : '',
      '',
      commentsBlock ? `# Previous Comments\n${commentsBlock}\n` : '',
      `# User Request\n${userMessage}`,
    ].filter(Boolean).join('\n');

    const result = await runLlmAgent({
      provider,
      systemPrompt,
      userMessage: contextParts,
      claudeTools: [],
      useGoogleSearch: false,
      internalFunctions: [],
      toolAdapter: createToolAdapter({
        ideaId: '',
        taskId,
        userId,
        workspaceId: '',
        projectId,
      }),
      workspaceEnv: project ? await getWorkspaceEnvMap(project.workspaceId) : {},
    });

    await db.insert(comments).values({
      taskId,
      authorId: userId,
      authorType: 'agent',
      content: result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await db.insert(comments).values({
      taskId,
      authorId: userId,
      authorType: 'agent',
      content: `Error: ${message}`,
    });
  } finally {
    runningComments.delete(taskId);
  }
}

export function isAgentTaskRunning(taskId: string): boolean {
  return runningTasks.has(taskId);
}
