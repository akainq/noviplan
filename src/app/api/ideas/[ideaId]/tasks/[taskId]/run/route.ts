import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaTasks } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { isValidSkillId } from '@/lib/agents/registry';
import { runAgentTask, isAgentTaskRunning } from '@/lib/agents/gateway';

type Params = { params: Promise<{ ideaId: string; taskId: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId, taskId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Idea not found', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const [task] = await db
      .select()
      .from(ideaTasks)
      .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)))
      .limit(1);

    if (!task) return jsonError('Task not found', 404);
    if (task.executorType !== 'agent') return jsonError('Task is not an agent task', 400);
    if (!task.agentSkillId || !isValidSkillId(task.agentSkillId)) {
      return jsonError('Task has no valid agentSkillId', 400);
    }
    if (isAgentTaskRunning(taskId)) {
      return jsonError('Task is already running', 409);
    }

    await db
      .update(ideaTasks)
      .set({ agentStatus: 'queued', agentResult: null, updatedAt: new Date() })
      .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)));

    runAgentTask({
      taskId,
      ideaId,
      userId: session.user.id,
      skillId: task.agentSkillId,
      taskTitle: task.title,
      taskDescription: task.description ?? null,
      targetArtifactId: task.targetArtifactId ?? null,
    }).catch(() => {});

    return jsonOk({ queued: true });
  } catch (error) {
    return handleApiError(error);
  }
}
