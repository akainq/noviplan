import { NextRequest } from 'next/server';
import { db } from '@/db';
import { tasks, projects } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string; taskId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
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

    const body = await req.json();
    const action = body.action as string;

    if (action === 'pause') {
      if (!task.isTimerRunning) return jsonOk(task);

      let elapsed = 0;
      if (task.timerStartedAt) {
        elapsed = Math.floor((Date.now() - new Date(task.timerStartedAt).getTime()) / 1000);
      }

      const [updated] = await db
        .update(tasks)
        .set({
          trackedSeconds: task.trackedSeconds + Math.max(0, elapsed),
          isTimerRunning: false,
          timerStartedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, taskId))
        .returning();

      return jsonOk(updated);
    }

    if (action === 'resume') {
      if (task.isTimerRunning) return jsonOk(task);

      const [updated] = await db
        .update(tasks)
        .set({
          isTimerRunning: true,
          timerStartedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(tasks.id, taskId))
        .returning();

      return jsonOk(updated);
    }

    return jsonError('action must be "pause" or "resume"', 400);
  } catch (error) {
    return handleApiError(error);
  }
}
