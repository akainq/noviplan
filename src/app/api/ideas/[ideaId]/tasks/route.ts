import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaTasks, users } from '@/db/schema';
import { eq, asc, sql } from 'drizzle-orm';
import { createIdeaTaskSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { isValidSkillId } from '@/lib/agents/registry';
import { runAgentTask } from '@/lib/agents/gateway';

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
        id: ideaTasks.id,
        ideaId: ideaTasks.ideaId,
        title: ideaTasks.title,
        description: ideaTasks.description,
        status: ideaTasks.status,
        executorType: ideaTasks.executorType,
        assigneeId: ideaTasks.assigneeId,
        agentSkillId: ideaTasks.agentSkillId,
        agentStatus: ideaTasks.agentStatus,
        agentResult: ideaTasks.agentResult,
        targetArtifactId: ideaTasks.targetArtifactId,
        priority: ideaTasks.priority,
        position: ideaTasks.position,
        createdAt: ideaTasks.createdAt,
        updatedAt: ideaTasks.updatedAt,
        assignee: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(ideaTasks)
      .leftJoin(users, eq(ideaTasks.assigneeId, users.id))
      .where(eq(ideaTasks.ideaId, ideaId))
      .orderBy(asc(ideaTasks.position));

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
    const parsed = createIdeaTaskSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const maxPos = await db
      .select({ max: sql<number>`coalesce(max(${ideaTasks.position}), -1)` })
      .from(ideaTasks)
      .where(eq(ideaTasks.ideaId, ideaId));

    const isAgent = parsed.data.executorType === 'agent';
    const skillId = parsed.data.agentSkillId ?? null;

    if (isAgent && (!skillId || !isValidSkillId(skillId))) {
      return jsonError('Invalid or missing agentSkillId for agent task', 400);
    }

    const [task] = await db
      .insert(ideaTasks)
      .values({
        ...parsed.data,
        ideaId,
        position: (maxPos[0]?.max ?? -1) + 1,
        agentStatus: isAgent ? 'queued' : 'idle',
      })
      .returning();

    if (isAgent && skillId) {
      runAgentTask({
        taskId: task.id,
        ideaId,
        userId: session.user.id,
        skillId,
        taskTitle: task.title,
        taskDescription: task.description ?? null,
      }).catch(() => {});
    }

    return jsonOk(task, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
