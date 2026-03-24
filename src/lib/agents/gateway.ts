import { db } from '@/db';
import { eq, and, asc } from 'drizzle-orm';
import { ideaTasks, ideaArtifacts, ideaComments, agentConfigs, tasks, projects, users } from '@/db/schema';
import { getSkill } from './registry';
import { createToolAdapter, loadIdeaForAgent } from './tool-adapter';
import { registerManagerCoreSkills } from './manager-core';
import { registerMarketingSkills } from './marketing-core';
import { isClaudeTool, buildClaudeToolsArray } from './claude-tool-defs';
import { runClaudeAgent } from './claude-engine';
import { getProjectArtifactsContext } from './project-context';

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

    const isRevise = skillId === 'manager.core.revise' && !!targetArtifactId;

    if (isRevise && !!process.env.ANTHROPIC_API_KEY) {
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

      const result = await runClaudeAgent({
        systemPrompt,
        userMessage,
        claudeTools: [],
        internalFunctions: ['updateIdeaArtifact', 'addIdeaComment'],
        toolAdapter,
      });

      await setIdeaAgentStatus(taskId, ideaId, 'done', result);

      await db
        .update(ideaTasks)
        .set({ status: 'done', updatedAt: new Date() })
        .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)));
      return;
    }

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

    const functions = agentConfig?.functions ?? [];
    const claudeToolIds = functions.filter(isClaudeTool);
    const internalFunctions = functions.filter((f) => !isClaudeTool(f));
    const hasClaudeTools = claudeToolIds.length > 0 && !!process.env.ANTHROPIC_API_KEY;

    let result: string;

    if (hasClaudeTools) {
      const claudeApiTools = buildClaudeToolsArray(claudeToolIds);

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

      result = await runClaudeAgent({
        systemPrompt,
        userMessage: contextParts.filter(Boolean).join('\n'),
        claudeTools: claudeApiTools,
        internalFunctions,
        toolAdapter,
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

    const functions = agentConfig?.functions ?? [];
    const claudeToolIds = functions.filter(isClaudeTool);
    const internalFunctions = functions.filter((f) => !isClaudeTool(f));
    const hasClaudeTools =
      (claudeToolIds.length > 0 || skillId.startsWith('marketing.')) &&
      !!process.env.ANTHROPIC_API_KEY;

    const artifactsContext = await getProjectArtifactsContext(projectId);

    let result: string;

    if (hasClaudeTools && !skillId.startsWith('marketing.')) {
      const claudeApiTools = buildClaudeToolsArray(claudeToolIds);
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

      result = await runClaudeAgent({
        systemPrompt,
        userMessage: contextParts.filter(Boolean).join('\n'),
        claudeTools: claudeApiTools,
        internalFunctions,
        toolAdapter,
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

export function isAgentTaskRunning(taskId: string): boolean {
  return runningTasks.has(taskId);
}
