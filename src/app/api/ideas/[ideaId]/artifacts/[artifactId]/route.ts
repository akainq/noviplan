import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaArtifacts } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { updateIdeaArtifactSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ ideaId: string; artifactId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId, artifactId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateIdeaArtifactSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [updated] = await db
      .update(ideaArtifacts)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(ideaArtifacts.id, artifactId), eq(ideaArtifacts.ideaId, ideaId)))
      .returning();

    if (!updated) return jsonError('Артефакт не найден', 404);
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId, artifactId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    await db.delete(ideaArtifacts).where(and(eq(ideaArtifacts.id, artifactId), eq(ideaArtifacts.ideaId, ideaId)));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
