import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaTasks, ideaArtifacts, ideaComments } from '@/db/schema';
import { eq, and, sql, inArray } from 'drizzle-orm';
import { requestArtifactRevisionSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { runAgentTask } from '@/lib/agents/gateway';

type Params = { params: Promise<{ ideaId: string; artifactId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId, artifactId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const [artifact] = await db
      .select()
      .from(ideaArtifacts)
      .where(and(eq(ideaArtifacts.id, artifactId), eq(ideaArtifacts.ideaId, ideaId)))
      .limit(1);
    if (!artifact) return jsonError('Артефакт не найден', 404);

    const [existingRevision] = await db
      .select({ id: ideaTasks.id })
      .from(ideaTasks)
      .where(
        and(
          eq(ideaTasks.ideaId, ideaId),
          eq(ideaTasks.targetArtifactId, artifactId),
          eq(ideaTasks.agentSkillId, 'manager.core.revise'),
          inArray(ideaTasks.agentStatus, ['queued', 'running']),
        ),
      )
      .limit(1);
    if (existingRevision) return jsonError('Доработка уже выполняется', 409);

    const body = await req.json();
    const parsed = requestArtifactRevisionSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [comment] = await db
      .insert(ideaComments)
      .values({
        ideaId,
        ideaArtifactId: artifactId,
        authorId: session.user.id,
        authorType: 'human',
        content: parsed.data.feedback,
      })
      .returning();

    const maxPos = await db
      .select({ max: sql<number>`coalesce(max(${ideaTasks.position}), -1)` })
      .from(ideaTasks)
      .where(eq(ideaTasks.ideaId, ideaId));

    const [task] = await db
      .insert(ideaTasks)
      .values({
        ideaId,
        title: `Revision: ${artifact.title}`,
        description: parsed.data.feedback,
        executorType: 'agent',
        agentSkillId: 'manager.core.revise',
        agentStatus: 'queued',
        targetArtifactId: artifactId,
        position: (maxPos[0]?.max ?? -1) + 1,
      })
      .returning();

    runAgentTask({
      taskId: task.id,
      ideaId,
      userId: session.user.id,
      skillId: 'manager.core.revise',
      taskTitle: task.title,
      taskDescription: parsed.data.feedback,
      targetArtifactId: artifactId,
    }).catch(() => {});

    return jsonOk({ taskId: task.id, commentId: comment.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
