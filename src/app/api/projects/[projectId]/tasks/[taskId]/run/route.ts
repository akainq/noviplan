import { NextRequest } from 'next/server';
import { db } from '@/db';
import { tasks, projects } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { isValidSkillId } from '@/lib/agents/registry';
import { runProjectAgentTask, isAgentTaskRunning } from '@/lib/agents/gateway';

type Params = { params: Promise<{ projectId: string; taskId: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
      .limit(1);

    if (!task) return jsonError('Задача не найдена', 404);
    if (task.executorType !== 'agent') return jsonError('Задача не является агентной', 400);
    if (!task.agentSkillId || !isValidSkillId(task.agentSkillId)) {
      return jsonError('Некорректный agentSkillId', 400);
    }
    if (isAgentTaskRunning(taskId)) {
      return jsonError('Задача уже выполняется', 409);
    }

    await db
      .update(tasks)
      .set({ agentStatus: 'queued', agentResult: null, updatedAt: new Date() })
      .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)));

    runProjectAgentTask({
      taskId,
      projectId,
      userId: session.user.id,
      skillId: task.agentSkillId,
      taskTitle: task.title,
      taskDescription: task.description ?? null,
    }).catch(() => {});

    return jsonOk({ queued: true });
  } catch (error) {
    return handleApiError(error);
  }
}
