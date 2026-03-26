import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, validationSteps, validationRuns } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { regenerateStep } from '@/lib/validation/pipeline-runner';
import { validationRetrySchema } from '@/lib/validators';

type Params = { params: Promise<{ ideaId: string; stepId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId, stepId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const [step] = await db
      .select()
      .from(validationSteps)
      .where(eq(validationSteps.id, stepId))
      .limit(1);

    if (!step) return jsonError('Шаг валидации не найден', 404);
    if (step.status === 'running' || step.status === 'reviewing' || step.status === 'awaiting_human') {
      return jsonError('Шаг уже выполняется и не может быть перегенерирован', 400);
    }

    const [run] = await db
      .select()
      .from(validationRuns)
      .where(
        and(eq(validationRuns.id, step.runId), eq(validationRuns.ideaId, ideaId)),
      )
      .limit(1);

    if (!run) return jsonError('Пайплайн не найден', 404);

    const body = await req.json().catch(() => ({}));
    const parsed = validationRetrySchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    regenerateStep(run.id, stepId, session.user.id, parsed.data.userFeedback).catch((err) => {
      console.error(`[validate/regenerate] Error regenerating step ${stepId}:`, err);
    });

    return jsonOk({ success: true, message: 'Шаг отправлен на перегенерацию' });
  } catch (error) {
    return handleApiError(error);
  }
}
