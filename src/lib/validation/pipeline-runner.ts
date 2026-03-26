import { db } from '@/db';
import {
  validationRuns,
  validationSteps,
  ideas,
  ideaArtifacts,
  ideaComments,
} from '@/db/schema';
import { eq, and, lte, inArray } from 'drizzle-orm';
import { createValidationRun } from './dispatcher';
import { executeStep } from './step-executor';
import { evaluateStep } from './critic-agent';
import { packContext } from './context-packer';
import { getStepDefinition } from './step-definitions';
import type { CriticVerdict } from '@/lib/validators';

const HUMAN_REVIEW_TIMEOUT_HOURS = 24;

const runningPipelines = new Set<string>();
type StepFailureReason = 'technical_error' | 'quality_reject' | 'awaiting_human';

export function isPipelineRunning(runId: string): boolean {
  return runningPipelines.has(runId);
}

export async function startPipeline(
  ideaId: string,
  userId: string,
): Promise<{ runId: string }> {
  const dispatch = await createValidationRun(ideaId, userId);

  runningPipelines.add(dispatch.runId);

  processStartingSteps(dispatch.runId, dispatch.startingStepIds, userId).catch(
    (err) => {
      console.error(`[pipeline-runner] Fatal error in pipeline ${dispatch.runId}:`, err);
      failPipeline(dispatch.runId).catch(() => {});
    },
  );

  return { runId: dispatch.runId };
}

export async function restartPipeline(
  ideaId: string,
  userId: string,
): Promise<{ runId: string }> {
  const activeRuns = await db
    .select({ id: validationRuns.id })
    .from(validationRuns)
    .where(
      and(
        eq(validationRuns.ideaId, ideaId),
        eq(validationRuns.status, 'running'),
      ),
    );

  if (activeRuns.length > 0) {
    await db
      .update(validationRuns)
      .set({ status: 'paused', updatedAt: new Date() })
      .where(
        and(
          eq(validationRuns.ideaId, ideaId),
          eq(validationRuns.status, 'running'),
        ),
      );

    for (const run of activeRuns) {
      runningPipelines.delete(run.id);
    }
  }

  return startPipeline(ideaId, userId);
}

export async function recoverRunIfOrphaned(runId: string): Promise<boolean> {
  if (isPipelineRunning(runId)) return false;

  const [run] = await db
    .select({
      id: validationRuns.id,
      status: validationRuns.status,
      triggeredBy: validationRuns.triggeredBy,
    })
    .from(validationRuns)
    .where(eq(validationRuns.id, runId))
    .limit(1);

  if (!run || run.status !== 'running') {
    return false;
  }

  const steps = await db
    .select({
      id: validationSteps.id,
      stepNumber: validationSteps.stepNumber,
      status: validationSteps.status,
      dependsOn: validationSteps.dependsOn,
    })
    .from(validationSteps)
    .where(eq(validationSteps.runId, runId));

  const interruptedStatuses: Array<(typeof steps)[number]['status']> = ['running', 'reviewing'];
  const interruptedStepIds = steps
    .filter((step) => interruptedStatuses.includes(step.status))
    .map((step) => step.id);

  if (interruptedStepIds.length > 0) {
    await db
      .update(validationSteps)
      .set({ status: 'pending', updatedAt: new Date() })
      .where(inArray(validationSteps.id, interruptedStepIds));
  }

  const refreshedSteps = await db
    .select({
      id: validationSteps.id,
      stepNumber: validationSteps.stepNumber,
      status: validationSteps.status,
      dependsOn: validationSteps.dependsOn,
    })
    .from(validationSteps)
    .where(eq(validationSteps.runId, runId));

  const completedNumbers = new Set(
    refreshedSteps
      .filter((step) => step.status === 'accepted' || step.status === 'skipped')
      .map((step) => step.stepNumber),
  );

  const readyStepIds = refreshedSteps
    .filter((step) => step.status === 'pending')
    .filter((step) => {
      const deps = (step.dependsOn as number[]) || [];
      return deps.every((dep) => completedNumbers.has(dep));
    })
    .map((step) => step.id);

  const allResolved = refreshedSteps.every(
    (step) => step.status === 'accepted' || step.status === 'skipped',
  );

  if (allResolved) {
    await runContextPackerAndComplete(runId, run.triggeredBy);
    return true;
  }

  if (readyStepIds.length === 0) {
    return false;
  }

  runningPipelines.add(runId);
  processStartingSteps(runId, readyStepIds, run.triggeredBy).catch((err) => {
    console.error(`[pipeline-runner] Recovery failed for pipeline ${runId}:`, err);
    failPipeline(runId).catch(() => {});
  });

  return true;
}

async function processStartingSteps(
  runId: string,
  stepIds: string[],
  userId: string,
): Promise<void> {
  const promises = stepIds.map((stepId) => processStep(runId, stepId, userId));
  await Promise.allSettled(promises);
}

async function processStep(
  runId: string,
  stepId: string,
  userId: string,
  previousFeedback?: CriticVerdict | null,
  userFeedback?: string | null,
): Promise<void> {
  try {
    await setStepStatus(stepId, 'running', true);

    const { artifactContent } = await executeStep(
      stepId,
      userId,
      previousFeedback,
      userFeedback,
    );

    const [step] = await db
      .select()
      .from(validationSteps)
      .where(eq(validationSteps.id, stepId))
      .limit(1);

    if (!step) return;

    const stepDef = getStepDefinition(step.stepNumber);
    if (!stepDef) return;

    if (stepDef.stepType === 'human_agent') {
      const deadline = new Date(Date.now() + HUMAN_REVIEW_TIMEOUT_HOURS * 60 * 60 * 1000);
      await db
        .update(validationSteps)
        .set({
          status: 'awaiting_human',
          failureReason: 'awaiting_human',
          failureMessage: 'Требуется подтверждение человеком перед проверкой критиком',
          humanReviewDeadline: deadline,
          updatedAt: new Date(),
        })
        .where(eq(validationSteps.id, stepId));
      return;
    }

    await runCriticAndHandle(runId, stepId, artifactContent, userId);
  } catch (error) {
    console.error(`[pipeline-runner] Error in step ${stepId}:`, error);
    await setStepFailure(
      stepId,
      'technical_error',
      error instanceof Error ? error.message.slice(0, 800) : String(error).slice(0, 800),
    );
    await setStepStatus(stepId, 'rejected');
    await pausePipeline(runId);
  }
}

export async function onHumanApproval(
  runId: string,
  stepId: string,
  userId: string,
): Promise<void> {
  const [step] = await db
    .select()
    .from(validationSteps)
    .where(
      and(eq(validationSteps.id, stepId), eq(validationSteps.status, 'awaiting_human')),
    )
    .limit(1);

  if (!step) throw new Error('Step not found or not awaiting human review');
  if (!step.artifactId) throw new Error('Step has no artifact to review');

  const [artifact] = await db
    .select({ content: ideaArtifacts.content })
    .from(ideaArtifacts)
    .where(eq(ideaArtifacts.id, step.artifactId))
    .limit(1);

  if (!artifact) throw new Error('Artifact not found');

  await runCriticAndHandle(runId, stepId, artifact.content, userId);
}

export async function onHumanReviewTimeout(
  runId: string,
  stepId: string,
  userId: string,
): Promise<void> {
  await onHumanApproval(runId, stepId, userId);
}

export async function skipStep(runId: string, stepId: string): Promise<void> {
  await setStepStatus(stepId, 'skipped', true);
  await tryUnlockDependents(runId, stepId);
}

export async function retryRejectedStep(
  runId: string,
  stepId: string,
  userId: string,
  userFeedback?: string | null,
): Promise<void> {
  const [step] = await db
    .select({
      id: validationSteps.id,
      stepNumber: validationSteps.stepNumber,
      stepTag: validationSteps.stepTag,
      runId: validationSteps.runId,
    })
    .from(validationSteps)
    .where(eq(validationSteps.id, stepId))
    .limit(1);

  if (!step) {
    throw new Error('Validation step not found');
  }

  const [run] = await db
    .select({ ideaId: validationRuns.ideaId })
    .from(validationRuns)
    .where(eq(validationRuns.id, runId))
    .limit(1);

  if (!run) {
    throw new Error('Validation run not found');
  }

  if (userFeedback && userFeedback.trim().length > 0) {
    await db.insert(ideaComments).values({
      ideaId: run.ideaId,
      authorId: userId,
      authorType: 'human',
      content: `Validation retry feedback (step ${step.stepNumber}, ${step.stepTag}):\n${userFeedback.trim()}`,
    });
  }

  await db
    .update(validationSteps)
    .set({
      retryCount: 0,
      status: 'pending',
      failureReason: null,
      failureMessage: null,
      updatedAt: new Date(),
    })
    .where(eq(validationSteps.id, stepId));

  await db
    .update(validationRuns)
    .set({ status: 'running', updatedAt: new Date() })
    .where(eq(validationRuns.id, runId));

  await processStep(runId, stepId, userId, undefined, userFeedback ?? null);
}

export async function regenerateStep(
  runId: string,
  stepId: string,
  userId: string,
  userFeedback?: string | null,
): Promise<void> {
  const [step] = await db
    .select({
      id: validationSteps.id,
      stepNumber: validationSteps.stepNumber,
      stepTag: validationSteps.stepTag,
      runId: validationSteps.runId,
      status: validationSteps.status,
    })
    .from(validationSteps)
    .where(eq(validationSteps.id, stepId))
    .limit(1);

  if (!step) {
    throw new Error('Validation step not found');
  }

  if (step.status === 'running' || step.status === 'reviewing') {
    throw new Error('Step is already in progress');
  }

  const [run] = await db
    .select({ ideaId: validationRuns.ideaId })
    .from(validationRuns)
    .where(eq(validationRuns.id, runId))
    .limit(1);

  if (!run) {
    throw new Error('Validation run not found');
  }

  if (userFeedback && userFeedback.trim().length > 0) {
    await db.insert(ideaComments).values({
      ideaId: run.ideaId,
      authorId: userId,
      authorType: 'human',
      content: `Validation regenerate feedback (step ${step.stepNumber}, ${step.stepTag}):\n${userFeedback.trim()}`,
    });
  }

  await db
    .update(validationSteps)
    .set({
      retryCount: 0,
      status: 'pending',
      artifactId: null,
      failureReason: null,
      failureMessage: null,
      humanReviewDeadline: null,
      updatedAt: new Date(),
    })
    .where(eq(validationSteps.id, stepId));

  await db
    .update(validationRuns)
    .set({ status: 'running', updatedAt: new Date() })
    .where(eq(validationRuns.id, runId));

  await processStep(runId, stepId, userId, undefined, userFeedback ?? null);
}

async function runCriticAndHandle(
  runId: string,
  stepId: string,
  artifactContent: string,
  userId: string,
): Promise<void> {
  await setStepStatus(stepId, 'reviewing', true);

  const [runData] = await db
    .select({ ideaId: validationRuns.ideaId })
    .from(validationRuns)
    .where(eq(validationRuns.id, runId))
    .limit(1);

  if (!runData) return;

  const [ideaData] = await db
    .select({ workspaceId: ideas.workspaceId })
    .from(ideas)
    .where(eq(ideas.id, runData.ideaId))
    .limit(1);

  if (!ideaData) return;

  const { verdict, hasCriticalIssue } = await evaluateStep(
    stepId,
    artifactContent,
    userId,
    ideaData.workspaceId,
    runData.ideaId,
  );

  if (hasCriticalIssue) {
    const criticalIssue = verdict.issues.find((i) => i.severity === 'critical');
    await setStepFailure(
      stepId,
      'quality_reject',
      criticalIssue?.description ?? 'Критик обнаружил критические проблемы качества',
    );
    await setStepStatus(stepId, 'escalated');
    await pausePipeline(runId);
    return;
  }

  if (verdict.verdict === 'ACCEPT') {
    await setStepStatus(stepId, 'accepted', true);
    await tryUnlockDependents(runId, stepId);
    return;
  }

  const [currentStep] = await db
    .select({ retryCount: validationSteps.retryCount, maxRetries: validationSteps.maxRetries })
    .from(validationSteps)
    .where(eq(validationSteps.id, stepId))
    .limit(1);

  if (!currentStep) return;

  if (verdict.verdict === 'REVISE' && currentStep.retryCount < currentStep.maxRetries) {
    await db
      .update(validationSteps)
      .set({ retryCount: currentStep.retryCount + 1, updatedAt: new Date() })
      .where(eq(validationSteps.id, stepId));

    await processStep(runId, stepId, userId, verdict);
    return;
  }

  const majorIssue = verdict.issues[0];
  await setStepFailure(
    stepId,
    'quality_reject',
    majorIssue?.description ?? 'Шаг отклонен критиком, требуется доработка контекста',
  );
  await setStepStatus(stepId, 'rejected');
  await pausePipeline(runId);
}

async function tryUnlockDependents(runId: string, completedStepId: string): Promise<void> {
  const allSteps = await db
    .select()
    .from(validationSteps)
    .where(eq(validationSteps.runId, runId));

  const completedStep = allSteps.find((s) => s.id === completedStepId);
  if (!completedStep) return;

  const completedNumbers = new Set(
    allSteps
      .filter((s) => s.status === 'accepted' || s.status === 'skipped')
      .map((s) => s.stepNumber),
  );

  const [run] = await db
    .select({ triggeredBy: validationRuns.triggeredBy })
    .from(validationRuns)
    .where(eq(validationRuns.id, runId))
    .limit(1);

  if (!run) return;

  const pendingSteps = allSteps.filter((s) => s.status === 'pending');

  for (const step of pendingSteps) {
    const deps = (step.dependsOn as number[]) || [];
    const allDepsResolved = deps.every((d) => completedNumbers.has(d));

    if (allDepsResolved) {
      processStep(runId, step.id, run.triggeredBy).catch((err) => {
        console.error(`[pipeline-runner] Error unlocking step ${step.id}:`, err);
      });
    }
  }

  const allResolved = allSteps.every(
    (s) =>
      s.id === completedStepId ||
      s.status === 'accepted' ||
      s.status === 'skipped',
  );

  if (allResolved) {
    await runContextPackerAndComplete(runId, run.triggeredBy);
  }
}

async function runContextPackerAndComplete(runId: string, userId: string): Promise<void> {
  try {
    await packContext(runId, userId);
  } catch (err) {
    console.error(`[pipeline-runner] Context packer error for run ${runId}:`, err);
  }
  await completePipeline(runId);
}

async function setStepStatus(
  stepId: string,
  status: 'pending' | 'running' | 'awaiting_human' | 'reviewing' | 'accepted' | 'rejected' | 'escalated' | 'skipped',
  clearFailure = false,
): Promise<void> {
  const updatePayload: {
    status: typeof status;
    updatedAt: Date;
    failureReason?: null;
    failureMessage?: null;
  } = {
    status,
    updatedAt: new Date(),
  };

  if (clearFailure) {
    updatePayload.failureReason = null;
    updatePayload.failureMessage = null;
  }

  await db
    .update(validationSteps)
    .set(updatePayload)
    .where(eq(validationSteps.id, stepId));
}

async function setStepFailure(
  stepId: string,
  reason: StepFailureReason,
  message: string,
): Promise<void> {
  await db
    .update(validationSteps)
    .set({
      failureReason: reason,
      failureMessage: message,
      updatedAt: new Date(),
    })
    .where(eq(validationSteps.id, stepId));
}

async function pausePipeline(runId: string): Promise<void> {
  await db
    .update(validationRuns)
    .set({ status: 'paused', updatedAt: new Date() })
    .where(eq(validationRuns.id, runId));

  runningPipelines.delete(runId);
}

async function completePipeline(runId: string): Promise<void> {
  await db
    .update(validationRuns)
    .set({ status: 'completed', updatedAt: new Date() })
    .where(eq(validationRuns.id, runId));

  runningPipelines.delete(runId);
}

async function failPipeline(runId: string): Promise<void> {
  await db
    .update(validationRuns)
    .set({ status: 'failed', updatedAt: new Date() })
    .where(eq(validationRuns.id, runId));

  runningPipelines.delete(runId);
}

export async function checkHumanReviewTimeouts(): Promise<void> {
  const overdueSteps = await db
    .select({
      id: validationSteps.id,
      runId: validationSteps.runId,
    })
    .from(validationSteps)
    .where(
      and(
        eq(validationSteps.status, 'awaiting_human'),
        lte(validationSteps.humanReviewDeadline, new Date()),
      ),
    );

  for (const step of overdueSteps) {
    const [run] = await db
      .select({ triggeredBy: validationRuns.triggeredBy })
      .from(validationRuns)
      .where(eq(validationRuns.id, step.runId))
      .limit(1);

    if (run) {
      onHumanReviewTimeout(step.runId, step.id, run.triggeredBy).catch((err) => {
        console.error(`[pipeline-runner] Timeout processing error for step ${step.id}:`, err);
      });
    }
  }
}

export async function getValidationStatus(runId: string) {
  const [run] = await db
    .select()
    .from(validationRuns)
    .where(eq(validationRuns.id, runId))
    .limit(1);

  if (!run) return null;

  const steps = await db
    .select()
    .from(validationSteps)
    .where(eq(validationSteps.runId, runId));

  return { run, steps };
}

export async function makeDecision(
  runId: string,
  userId: string,
  decision: 'go' | 'no_go',
  decisionNote?: string,
): Promise<void> {
  await db
    .update(validationRuns)
    .set({
      goNoGoDecision: decision,
      decisionNote: decisionNote ?? null,
      decidedBy: userId,
      decidedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(validationRuns.id, runId));
}
