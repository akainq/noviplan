import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, validationRuns } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { validationDecisionSchema } from '@/lib/validators';
import { makeDecision } from '@/lib/validation/pipeline-runner';

type Params = { params: Promise<{ ideaId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const [latestRun] = await db
      .select()
      .from(validationRuns)
      .where(eq(validationRuns.ideaId, ideaId))
      .orderBy(desc(validationRuns.createdAt))
      .limit(1);

    if (!latestRun) return jsonError('Пайплайн валидации не найден', 404);
    if (latestRun.status !== 'completed') {
      return jsonError('Пайплайн ещё не завершён', 400);
    }

    const body = await req.json();
    const parsed = validationDecisionSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    await makeDecision(
      latestRun.id,
      session.user.id,
      parsed.data.decision,
      parsed.data.decisionNote,
    );

    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
