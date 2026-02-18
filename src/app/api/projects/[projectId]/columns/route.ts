import { NextRequest } from 'next/server';
import { db } from '@/db';
import { columns, projects, tasks } from '@/db/schema';
import { eq, and, asc, sql } from 'drizzle-orm';
import { createColumnSchema, updateColumnsSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const result = await db
      .select()
      .from(columns)
      .where(eq(columns.projectId, projectId))
      .orderBy(asc(columns.position));

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = createColumnSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const maxPos = await db
      .select({ max: sql<number>`coalesce(max(${columns.position}), -1)` })
      .from(columns)
      .where(eq(columns.projectId, projectId));

    const [col] = await db
      .insert(columns)
      .values({
        ...parsed.data,
        projectId,
        position: (maxPos[0]?.max ?? -1) + 1,
      })
      .returning();

    return jsonOk(col, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateColumnsSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const updates = parsed.data;
    for (const col of updates) {
      await db
        .update(columns)
        .set({
          name: col.name,
          color: col.color,
          columnType: col.columnType,
          position: col.position,
        })
        .where(and(eq(columns.id, col.id), eq(columns.projectId, projectId)));
    }

    const result = await db
      .select()
      .from(columns)
      .where(eq(columns.projectId, projectId))
      .orderBy(asc(columns.position));

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const { searchParams } = new URL(req.url);
    const columnId = searchParams.get('columnId');
    const moveToId = searchParams.get('moveToId');

    if (!columnId) return jsonError('columnId обязателен', 400);

    if (moveToId) {
      await db
        .update(tasks)
        .set({ columnId: moveToId })
        .where(eq(tasks.columnId, columnId));
    }

    await db
      .delete(columns)
      .where(and(eq(columns.id, columnId), eq(columns.projectId, projectId)));

    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
