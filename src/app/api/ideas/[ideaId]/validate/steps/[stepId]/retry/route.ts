import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, validationSteps, validationRuns } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { retryRejectedStep } from '@/lib/validation/pipeline-runner';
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
    if (step.status !== 'rejected' && step.status !== 'escalated') {
      return jsonError('Повторить можно только отклонённый или эскалированный шаг', 400);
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

    const retryContextText = formatRetryFeedback(
      parsed.data.userFeedback ?? null,
      parsed.data.retryBlocks ?? [],
    );

    retryRejectedStep(run.id, stepId, session.user.id, retryContextText).catch((err) => {
      console.error(`[validate/retry] Error retrying step ${stepId}:`, err);
    });

    return jsonOk({ success: true, message: 'Шаг отправлен на повторное выполнение' });
  } catch (error) {
    return handleApiError(error);
  }
}

function formatRetryFeedback(
  userFeedback: string | null,
  retryBlocks: Array<{ criterion: string; fact: string; source: string }>,
): string | null {
  const parts: string[] = [];
  if (userFeedback && userFeedback.trim().length > 0) {
    parts.push(userFeedback.trim());
  }

  if (retryBlocks.length > 0) {
    parts.push('Структурированный контекст для retry:');
    for (const block of retryBlocks) {
      parts.push(
        `- Критерий: ${block.criterion}\n  Факт: ${block.fact}\n  Источник: ${block.source}`,
      );
    }
  }

  if (parts.length === 0) {
    return null;
  }

  return parts.join('\n\n');
}
