import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, ideaTasks } from '@/db/schema';
import { eq, and, asc } from 'drizzle-orm';
import { updateIdeaTaskSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { isValidSkillId } from '@/lib/agents/registry';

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

    const [task] = await db
      .select()
      .from(ideaTasks)
      .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)))
      .limit(1);

    if (!task) return jsonError('Задача не найдена', 404);

    const { status, position, ...rest } = parsed.data;
    const updatePayload: Record<string, unknown> = { ...rest };
    const hasStatusOrPosition = status !== undefined || position !== undefined;
    const nextExecutorType = (updatePayload.executorType as string | null | undefined) ?? task.executorType ?? 'human';
    const hasExplicitSkill = Object.prototype.hasOwnProperty.call(updatePayload, 'agentSkillId');
    const nextAgentSkillId = hasExplicitSkill
      ? ((updatePayload.agentSkillId as string | null | undefined) ?? null)
      : (task.agentSkillId ?? null);

    if (nextExecutorType === 'agent' && (!nextAgentSkillId || !isValidSkillId(nextAgentSkillId))) {
      return jsonError('Invalid or missing agentSkillId for agent task', 400);
    }

    if (nextExecutorType === 'human') {
      updatePayload.agentSkillId = null;
      updatePayload.agentStatus = 'idle';
      updatePayload.agentResult = null;
    } else if (task.executorType !== 'agent' && nextExecutorType === 'agent') {
      updatePayload.agentStatus = 'idle';
      updatePayload.agentResult = null;
    }

    let updated = null;

    if (!hasStatusOrPosition) {
      const [simpleUpdate] = await db
        .update(ideaTasks)
        .set({ ...updatePayload, updatedAt: new Date() })
        .where(and(eq(ideaTasks.id, taskId), eq(ideaTasks.ideaId, ideaId)))
        .returning();
      updated = simpleUpdate ?? null;
    } else {
      const statuses: Array<'todo' | 'in_progress' | 'review' | 'done'> = ['todo', 'in_progress', 'review', 'done'];
      const currentStatus = (task.status ?? 'todo') as (typeof statuses)[number];
      const targetStatus = (status ?? currentStatus) as (typeof statuses)[number];

      await db.transaction(async (tx) => {
        const allTasks = await tx
          .select({
            id: ideaTasks.id,
            status: ideaTasks.status,
            position: ideaTasks.position,
          })
          .from(ideaTasks)
          .where(eq(ideaTasks.ideaId, ideaId))
          .orderBy(asc(ideaTasks.position), asc(ideaTasks.createdAt));

        const grouped: Record<(typeof statuses)[number], Array<{ id: string; status: (typeof statuses)[number]; position: number }>> = {
          todo: [],
          in_progress: [],
          review: [],
          done: [],
        };

        for (const item of allTasks) {
          const itemStatus = (item.status ?? 'todo') as (typeof statuses)[number];
          grouped[itemStatus].push({
            id: item.id,
            status: itemStatus,
            position: item.position,
          });
        }

        grouped[currentStatus] = grouped[currentStatus].filter((item) => item.id !== taskId);

        const targetList = grouped[targetStatus];
        const rawTargetPosition = position ?? (targetStatus === currentStatus ? task.position : targetList.length);
        const safeTargetPosition = Math.max(0, Math.min(rawTargetPosition, targetList.length));

        targetList.splice(safeTargetPosition, 0, {
          id: taskId,
          status: targetStatus,
          position: safeTargetPosition,
        });

        const originalById = new Map(
          allTasks.map((item) => [
            item.id,
            {
              status: (item.status ?? 'todo') as (typeof statuses)[number],
              position: item.position,
            },
          ]),
        );

        const now = new Date();
        for (const current of statuses) {
          const column = grouped[current];
          for (let idx = 0; idx < column.length; idx += 1) {
            const item = column[idx];
            const original = originalById.get(item.id);
            if (!original) continue;

            const changed = original.status !== current || original.position !== idx;
            if (!changed && item.id !== taskId) continue;

            const updateData: Record<string, unknown> = {
              status: current,
              position: idx,
              updatedAt: now,
            };

            if (item.id === taskId) {
              Object.assign(updateData, updatePayload);
            }

            const [row] = await tx
              .update(ideaTasks)
              .set(updateData)
              .where(and(eq(ideaTasks.id, item.id), eq(ideaTasks.ideaId, ideaId)))
              .returning();

            if (item.id === taskId) {
              updated = row ?? null;
            }
          }
        }
      });
    }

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
