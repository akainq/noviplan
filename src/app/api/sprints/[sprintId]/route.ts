import { NextRequest } from 'next/server';
import { db } from '@/db';
import { sprints, projects, tasks } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { updateSprintSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ sprintId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { sprintId } = await params;

    const [sprint] = await db.select().from(sprints).where(eq(sprints.id, sprintId)).limit(1);
    if (!sprint) return jsonError('Спринт не найден', 404);

    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, sprint.projectId))
      .limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateSprintSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [updated] = await db
      .update(sprints)
      .set(parsed.data)
      .where(eq(sprints.id, sprintId))
      .returning();

    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { sprintId } = await params;

    const [sprint] = await db.select().from(sprints).where(eq(sprints.id, sprintId)).limit(1);
    if (!sprint) return jsonError('Спринт не найден', 404);

    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, sprint.projectId))
      .limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    // Move tasks to backlog
    await db
      .update(tasks)
      .set({ sprintId: null })
      .where(eq(tasks.sprintId, sprintId));

    await db.delete(sprints).where(eq(sprints.id, sprintId));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
