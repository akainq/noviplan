import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { updateIdeaSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ ideaId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);

    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    let author = null;
    if (idea.authorId) {
      const [user] = await db
        .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl })
        .from(users)
        .where(eq(users.id, idea.authorId))
        .limit(1);
      author = user ?? null;
    }

    return jsonOk({ ...idea, author });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateIdeaSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [updated] = await db
      .update(ideas)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(ideas.id, ideaId))
      .returning();

    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    await db.delete(ideas).where(eq(ideas.id, ideaId));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
