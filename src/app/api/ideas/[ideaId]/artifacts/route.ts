import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaArtifacts, users } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { createIdeaArtifactSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ ideaId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const result = await db
      .select({
        id: ideaArtifacts.id,
        ideaId: ideaArtifacts.ideaId,
        ideaTaskId: ideaArtifacts.ideaTaskId,
        title: ideaArtifacts.title,
        content: ideaArtifacts.content,
        artifactType: ideaArtifacts.artifactType,
        authorType: ideaArtifacts.authorType,
        authorId: ideaArtifacts.authorId,
        createdAt: ideaArtifacts.createdAt,
        updatedAt: ideaArtifacts.updatedAt,
        author: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(ideaArtifacts)
      .leftJoin(users, eq(ideaArtifacts.authorId, users.id))
      .where(eq(ideaArtifacts.ideaId, ideaId))
      .orderBy(asc(ideaArtifacts.createdAt));

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = createIdeaArtifactSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [artifact] = await db
      .insert(ideaArtifacts)
      .values({
        ...parsed.data,
        ideaId,
        authorId: session.user.id,
      })
      .returning();

    return jsonOk(artifact, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
