import { NextRequest } from 'next/server';
import { db } from '@/db';
import { tasks, projects, columns, statusLog } from '@/db/schema';
import { eq, and, gt, gte, sql } from 'drizzle-orm';
import { moveTaskSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string; taskId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = moveTaskSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const { columnId: newColumnId, position: newPosition, sprintId } = parsed.data;

    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
      .limit(1);

    if (!task) return jsonError('Задача не найдена', 404);

    const oldColumnId = task.columnId;
    const columnChanged = oldColumnId !== newColumnId;

    // Shift positions
    if (columnChanged) {
      await db
        .update(tasks)
        .set({ position: sql`${tasks.position} - 1` })
        .where(
          and(
            eq(tasks.projectId, projectId),
            eq(tasks.columnId, oldColumnId),
            gt(tasks.position, task.position),
          ),
        );
    }

    await db
      .update(tasks)
      .set({ position: sql`${tasks.position} + 1` })
      .where(
        and(
          eq(tasks.projectId, projectId),
          eq(tasks.columnId, newColumnId),
          gte(tasks.position, newPosition),
          ...(oldColumnId === newColumnId ? [sql`${tasks.id} != ${taskId}`] : []),
        ),
      );

    // Build update data
    const updateData: Record<string, unknown> = {
      columnId: newColumnId,
      position: newPosition,
      updatedAt: new Date(),
    };

    if (sprintId !== undefined) {
      updateData.sprintId = sprintId;
    }

    // Handle time tracking on column change
    if (columnChanged) {
      const [newCol] = await db.select().from(columns).where(eq(columns.id, newColumnId)).limit(1);
      const [oldCol] = await db.select().from(columns).where(eq(columns.id, oldColumnId)).limit(1);

      // Stop timer: accumulate elapsed time
      if (task.isTimerRunning && task.timerStartedAt) {
        const elapsed = Math.floor((Date.now() - new Date(task.timerStartedAt).getTime()) / 1000);
        updateData.trackedSeconds = task.trackedSeconds + Math.max(0, elapsed);
        updateData.isTimerRunning = false;
        updateData.timerStartedAt = null;
      }

      // Auto-start timer if moving to in_progress column
      if (newCol?.columnType === 'in_progress') {
        updateData.isTimerRunning = true;
        updateData.timerStartedAt = new Date();
      }

      // Log status change
      await db.insert(statusLog).values({
        taskId,
        fromColumnId: oldColumnId,
        toColumnId: newColumnId,
        fromColumnName: oldCol?.name ?? 'Unknown',
        toColumnName: newCol?.name ?? 'Unknown',
        userId: session.user.id,
      });
    }

    const [updated] = await db
      .update(tasks)
      .set(updateData)
      .where(eq(tasks.id, taskId))
      .returning();

    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
