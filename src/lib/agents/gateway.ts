import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { ideaTasks, agentConfigs } from '@/db/schema';
import { getSkill } from './registry';
import { createToolAdapter, loadIdeaForAgent } from './tool-adapter';
import { registerManagerCoreSkills } from './manager-core';
import { isClaudeTool, buildClaudeToolsArray } from './claude-tool-defs';
import { runClaudeAgent } from './claude-engine';

let initialized = false;

function ensureSkillsRegistered() {
  if (initialized) return;
  registerManagerCoreSkills();
  initialized = true;
}

const runningTasks = new Set<string>();

async function setAgentStatus(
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

export async function runAgentTask(opts: {
  taskId: string;
  ideaId: string;
  userId: string;
  skillId: string;
  taskTitle: string;
  taskDescription: string | null;
}): Promise<void> {
  ensureSkillsRegistered();

  const { taskId, ideaId, userId, skillId, taskTitle, taskDescription } = opts;

  if (runningTasks.has(taskId)) return;
  runningTasks.add(taskId);

  try {
    const skill = getSkill(skillId);
    if (!skill) {
      await setAgentStatus(taskId, ideaId, 'failed', `Unknown skill: ${skillId}`);
      return;
    }

    await setAgentStatus(taskId, ideaId, 'running');

    const idea = await loadIdeaForAgent(ideaId);
    if (!idea) {
      await setAgentStatus(taskId, ideaId, 'failed', 'Idea not found');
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
      });
    }

    await setAgentStatus(taskId, ideaId, 'done', result);

    await db
      .update(ideaTasks)
      .set({ status: 'done', updatedAt: new Date() })
      .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await setAgentStatus(taskId, ideaId, 'failed', `Error: ${message}`);
  } finally {
    runningTasks.delete(taskId);
  }
}

export function isAgentTaskRunning(taskId: string): boolean {
  return runningTasks.has(taskId);
}
