import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, validationRuns, validationSteps, validationReviews } from '@/db/schema';
import { eq, desc, inArray } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { startValidationSchema } from '@/lib/validators';
import { startPipeline } from '@/lib/validation/pipeline-runner';

type Params = { params: Promise<{ ideaId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    if (!process.env.ANTHROPIC_API_KEY) {
      return jsonError('ANTHROPIC_API_KEY не настроен', 500);
    }

    const body = await req.json().catch(() => ({}));
    const parsed = startValidationSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const { runId } = await startPipeline(ideaId, session.user.id);

    return jsonOk({ runId }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(_req: NextRequest, { params }: Params) {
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

    if (!latestRun) return jsonOk({ run: null, steps: [], reviews: [] });

    const steps = await db
      .select()
      .from(validationSteps)
      .where(eq(validationSteps.runId, latestRun.id));

    const stepIds = steps.map((s) => s.id);

    let reviews: Array<typeof validationReviews.$inferSelect> = [];
    if (stepIds.length > 0) {
      reviews = await db
        .select()
        .from(validationReviews)
        .where(inArray(validationReviews.stepId, stepIds));
    }

    return jsonOk({ run: latestRun, steps, reviews });
  } catch (error) {
    return handleApiError(error);
  }
}
