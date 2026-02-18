import { NextRequest } from 'next/server';
import { db } from '@/db';
import { tags, projects } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { createTagSchema, updateTagSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const result = await db.select().from(tags).where(eq(tags.projectId, projectId));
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
    const parsed = createTagSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [tag] = await db
      .insert(tags)
      .values({ ...parsed.data, projectId })
      .returning();

    return jsonOk(tag, 201);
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
    const { id: tagId, ...data } = body;
    const parsed = updateTagSchema.safeParse(data);
    if (!parsed.success || !tagId) return jsonError('Некорректные данные', 400);

    const [updated] = await db
      .update(tags)
      .set(parsed.data)
      .where(and(eq(tags.id, tagId), eq(tags.projectId, projectId)))
      .returning();

    return jsonOk(updated);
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
    const tagId = searchParams.get('tagId');
    if (!tagId) return jsonError('tagId обязателен', 400);

    await db.delete(tags).where(and(eq(tags.id, tagId), eq(tags.projectId, projectId)));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
