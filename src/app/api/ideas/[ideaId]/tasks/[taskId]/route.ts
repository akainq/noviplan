import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaTasks } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { updateIdeaTaskSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ ideaId: string; taskId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId, taskId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateIdeaTaskSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [updated] = await db
      .update(ideaTasks)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)))
      .returning();

    if (!updated) return jsonError('Задача не найдена', 404);
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId, taskId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    await db.delete(ideaTasks).where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
