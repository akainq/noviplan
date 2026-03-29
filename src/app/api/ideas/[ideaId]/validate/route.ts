import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, validationRuns, validationSteps, validationReviews, ideaArtifacts, validationStepArtifacts } from '@/db/schema';
import { eq, desc, inArray } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { startValidationSchema } from '@/lib/validators';
import { startPipeline, recoverRunIfOrphaned } from '@/lib/validation/pipeline-runner';
import { hasAnyLlmApiKeyConfigured } from '@/lib/agents/provider-selection';

type Params = { params: Promise<{ ideaId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    if (!hasAnyLlmApiKeyConfigured()) {
      return jsonError(
        'Не настроен ни один LLM API ключ (ANTHROPIC_API_KEY, GEMINI_API_KEY, REPLICATE_API_TOKEN или GROQ_API_KEY)',
        500,
      );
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

    const runHistory = await db
      .select({
        id: validationRuns.id,
        status: validationRuns.status,
        createdAt: validationRuns.createdAt,
        updatedAt: validationRuns.updatedAt,
        goNoGoDecision: validationRuns.goNoGoDecision,
      })
      .from(validationRuns)
      .where(eq(validationRuns.ideaId, ideaId))
      .orderBy(desc(validationRuns.createdAt))
      .limit(10);

    const [latestRun] = await db
      .select()
      .from(validationRuns)
      .where(eq(validationRuns.ideaId, ideaId))
      .orderBy(desc(validationRuns.createdAt))
      .limit(1);

    if (!latestRun) {
      return jsonOk({
        run: null,
        steps: [],
        reviews: [],
        stepArtifacts: [],
        runHistory: [],
        stepReports: [],
      });
    }

    await recoverRunIfOrphaned(latestRun.id);

    const steps = await db
      .select()
      .from(validationSteps)
      .where(eq(validationSteps.runId, latestRun.id));
    const stepIds = steps.map((step) => step.id);

    let reviews: Array<typeof validationReviews.$inferSelect> = [];
    if (stepIds.length > 0) {
      reviews = await db
        .select()
        .from(validationReviews)
        .where(inArray(validationReviews.stepId, stepIds));
    }

    let stepArtifactLinks: Array<{
      stepId: string;
      artifactId: string;
      createdAt: Date;
    }> = [];

    if (stepIds.length > 0) {
      stepArtifactLinks = await db
        .select({
          stepId: validationStepArtifacts.stepId,
          artifactId: validationStepArtifacts.artifactId,
          createdAt: validationStepArtifacts.createdAt,
        })
        .from(validationStepArtifacts)
        .where(inArray(validationStepArtifacts.stepId, stepIds))
        .orderBy(desc(validationStepArtifacts.createdAt));
    }

    const latestArtifactByStepId = new Map<string, string>();
    for (const link of stepArtifactLinks) {
      if (!latestArtifactByStepId.has(link.stepId)) {
        latestArtifactByStepId.set(link.stepId, link.artifactId);
      }
    }

    const artifactIds = [...new Set([...latestArtifactByStepId.values()])];

    let stepArtifacts: Array<{
      id: string;
      title: string;
      content: string;
      updatedAt: Date;
    }> = [];

    if (artifactIds.length > 0) {
      stepArtifacts = await db
        .select({
          id: ideaArtifacts.id,
          title: ideaArtifacts.title,
          content: ideaArtifacts.content,
          updatedAt: ideaArtifacts.updatedAt,
        })
        .from(ideaArtifacts)
        .where(inArray(ideaArtifacts.id, artifactIds));
    }

    const artifactById = new Map(stepArtifacts.map((artifact) => [artifact.id, artifact]));

    const latestReviewByStepId = new Map<string, typeof validationReviews.$inferSelect>();
    const reviewsByDate = [...reviews].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    for (const review of reviewsByDate) {
      if (!latestReviewByStepId.has(review.stepId)) {
        latestReviewByStepId.set(review.stepId, review);
      }
    }

    const stepReports = steps.map((step) => ({
      step,
      latestReview: latestReviewByStepId.get(step.id) ?? null,
      artifact: latestArtifactByStepId.get(step.id)
        ? artifactById.get(latestArtifactByStepId.get(step.id)!) ?? null
        : null,
    }));

    return jsonOk({
      run: latestRun,
      steps,
      reviews,
      stepArtifacts,
      runHistory,
      stepReports,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
