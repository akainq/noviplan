import { NextRequest } from 'next/server';
import { db } from '@/db';
import { comments, tasks, projects, users } from '@/db/schema';
import { eq, and, asc } from 'drizzle-orm';
import { createCommentSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { runAgentComment, isAgentCommentRunning } from '@/lib/agents/gateway';

type Params = { params: Promise<{ projectId: string; taskId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const result = await db
      .select({
        id: comments.id,
        content: comments.content,
        authorType: comments.authorType,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
        author: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(comments)
      .innerJoin(users, eq(comments.authorId, users.id))
      .where(eq(comments.taskId, taskId))
      .orderBy(asc(comments.createdAt));

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
      .limit(1);
    if (!task) return jsonError('Задача не найдена', 404);

    const body = await req.json();
    const parsed = createCommentSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [comment] = await db
      .insert(comments)
      .values({
        taskId,
        authorId: session.user.id,
        authorType: 'human',
        content: parsed.data.content,
      })
      .returning();

    let agentTriggered = false;

    if (parsed.data.mentionAgent) {
      if (isAgentCommentRunning(taskId)) {
        return jsonOk({ ...comment, agentTriggered: false, agentBusy: true }, 201);
      }

      runAgentComment({
        taskId,
        projectId,
        userId: session.user.id,
        userMessage: parsed.data.content,
      }).catch(() => {});

      agentTriggered = true;
    }

    return jsonOk({ ...comment, agentTriggered }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
