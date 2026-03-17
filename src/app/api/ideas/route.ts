import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, workspaces, users } from '@/db/schema';
import { eq, and, asc, sql } from 'drizzle-orm';
import { createIdeaSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    if (!workspaceId) return jsonError('workspaceId обязателен', 400);

    await requireWorkspaceMember(workspaceId, session.user.id);

    const status = searchParams.get('status');
    const conditions = [eq(ideas.workspaceId, workspaceId)];

    if (status) {
      conditions.push(eq(ideas.status, status as typeof ideas.status.enumValues[number]));
    }

    const result = await db
      .select({
        id: ideas.id,
        workspaceId: ideas.workspaceId,
        number: ideas.number,
        slug: ideas.slug,
        title: ideas.title,
        description: ideas.description,
        status: ideas.status,
        goalText: ideas.goalText,
        decisionNote: ideas.decisionNote,
        promotedProjectId: ideas.promotedProjectId,
        authorId: ideas.authorId,
        priority: ideas.priority,
        position: ideas.position,
        createdAt: ideas.createdAt,
        updatedAt: ideas.updatedAt,
        author: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(ideas)
      .leftJoin(users, eq(ideas.authorId, users.id))
      .where(and(...conditions))
      .orderBy(asc(ideas.position));

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    if (!workspaceId) return jsonError('workspaceId обязателен', 400);

    await requireWorkspaceMember(workspaceId, session.user.id);

    const body = await req.json();
    const parsed = createIdeaSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const maxPos = await db
      .select({ max: sql<number>`coalesce(max(${ideas.position}), -1)` })
      .from(ideas)
      .where(eq(ideas.workspaceId, workspaceId));

    const [updated] = await db
      .update(workspaces)
      .set({ ideaCounter: sql`${workspaces.ideaCounter} + 1` })
      .where(eq(workspaces.id, workspaceId))
      .returning({ ideaCounter: workspaces.ideaCounter });

    const ideaNumber = updated.ideaCounter;
    const slug = `IDEA-${ideaNumber}`;

    const [idea] = await db
      .insert(ideas)
      .values({
        ...parsed.data,
        workspaceId,
        number: ideaNumber,
        slug,
        authorId: session.user.id,
        position: (maxPos[0]?.max ?? -1) + 1,
      })
      .returning();

    return jsonOk(idea, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
