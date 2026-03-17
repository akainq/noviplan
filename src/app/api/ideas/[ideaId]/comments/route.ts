import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaComments, users } from '@/db/schema';
import { eq, and, asc } from 'drizzle-orm';
import { createIdeaCommentSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ ideaId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const { searchParams } = new URL(req.url);
    const ideaTaskId = searchParams.get('ideaTaskId');
    const ideaArtifactId = searchParams.get('ideaArtifactId');

    const conditions = [eq(ideaComments.ideaId, ideaId)];
    if (ideaTaskId) {
      conditions.push(eq(ideaComments.ideaTaskId, ideaTaskId));
    }
    if (ideaArtifactId) {
      conditions.push(eq(ideaComments.ideaArtifactId, ideaArtifactId));
    }

    const result = await db
      .select({
        id: ideaComments.id,
        ideaId: ideaComments.ideaId,
        ideaTaskId: ideaComments.ideaTaskId,
        content: ideaComments.content,
        authorType: ideaComments.authorType,
        createdAt: ideaComments.createdAt,
        updatedAt: ideaComments.updatedAt,
        author: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(ideaComments)
      .innerJoin(users, eq(ideaComments.authorId, users.id))
      .where(and(...conditions))
      .orderBy(asc(ideaComments.createdAt));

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
    const parsed = createIdeaCommentSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [comment] = await db
      .insert(ideaComments)
      .values({
        ideaId,
        authorId: session.user.id,
        content: parsed.data.content,
        ideaTaskId: parsed.data.ideaTaskId ?? null,
        ideaArtifactId: parsed.data.ideaArtifactId ?? null,
      })
      .returning();

    return jsonOk(comment, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
