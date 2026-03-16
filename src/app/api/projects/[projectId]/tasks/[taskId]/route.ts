import { NextRequest } from 'next/server';
import { db } from '@/db';
import { serializeEstimateValue } from '@/db/config';
import { tasks, projects, taskTags, users, tags } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { updateTaskSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string; taskId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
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

    const taskTagsList = await db
      .select({ id: tags.id, name: tags.name, color: tags.color })
      .from(taskTags)
      .innerJoin(tags, eq(taskTags.tagId, tags.id))
      .where(eq(taskTags.taskId, taskId));

    let assignee = null;
    if (task.assigneeId) {
      const [user] = await db
        .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl })
        .from(users)
        .where(eq(users.id, task.assigneeId))
        .limit(1);
      assignee = user ?? null;
    }

    return jsonOk({ ...task, tags: taskTagsList, assignee });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const { tagIds, estimateValue, ...taskData } = parsed.data;

    const [updated] = await db
      .update(tasks)
      .set({
        ...taskData,
        ...(estimateValue !== undefined ? { estimateValue: serializeEstimateValue(estimateValue) } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
      .returning();

    if (!updated) return jsonError('Задача не найдена', 404);

    if (tagIds !== undefined) {
      await db.delete(taskTags).where(eq(taskTags.taskId, taskId));
      if (tagIds.length > 0) {
        await db.insert(taskTags).values(
          tagIds.map((tagId) => ({ taskId, tagId })),
        );
      }
    }

    // Return tags with the updated task
    const updatedTags = await db
      .select({ id: tags.id, name: tags.name, color: tags.color })
      .from(taskTags)
      .innerJoin(tags, eq(taskTags.tagId, tags.id))
      .where(eq(taskTags.taskId, taskId));

    return jsonOk({ ...updated, tags: updatedTags });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    await db.delete(tasks).where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
