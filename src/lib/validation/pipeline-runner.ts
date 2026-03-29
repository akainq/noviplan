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
import type { CriticVerdict } from '@/lib/validators';

const runningPipelines = new Set<string>();
type StepFailureReason = 'technical_error' | 'quality_reject' | 'needs_human_decision';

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

  const sortedSteps = [...refreshedSteps].sort((a, b) => a.stepNumber - b.stepNumber);
  const nextReadyStep = sortedSteps.find((step) => {
    if (step.status !== 'pending') return false;
    const deps = (step.dependsOn as number[]) || [];
    const depsResolved = deps.every((dep) => completedNumbers.has(dep));
    if (!depsResolved) return false;
    const previousSteps = sortedSteps.filter((candidate) => candidate.stepNumber < step.stepNumber);
    return previousSteps.every(
      (candidate) => candidate.status === 'accepted' || candidate.status === 'skipped',
    );
  });

  const allResolved = refreshedSteps.every(
    (step) => step.status === 'accepted' || step.status === 'skipped',
  );

  if (allResolved) {
    await runContextPackerAndComplete(runId, run.triggeredBy);
    return true;
  }

  if (!nextReadyStep) {
    return false;
  }

  runningPipelines.add(runId);
  processStartingSteps(runId, [nextReadyStep.id], run.triggeredBy).catch((err) => {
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
  const [firstStepId] = stepIds;
  if (!firstStepId) return;
  await processStep(runId, firstStepId, userId);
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

    await runCriticAndHandle(runId, stepId, artifactContent, userId);
  } catch (error) {
    console.error(`[pipeline-runner] Error in step ${stepId}:`, error);
    await setStepFailure(
      stepId,
      'technical_error',
      error instanceof Error ? error.message.slice(0, 800) : String(error).slice(0, 800),
    );
    await setStepStatus(stepId, 'needs_human_decision');
  }
}

export async function onHumanApproval(
  runId: string,
  stepId: string,
  _userId: string,
): Promise<void> {
  const [step] = await db
    .select()
    .from(validationSteps)
    .where(
      and(eq(validationSteps.id, stepId), eq(validationSteps.status, 'needs_human_decision')),
    )
    .limit(1);

  if (!step) throw new Error('Step not found or not awaiting human decision');

  await setStepStatus(stepId, 'accepted', true);
  await tryUnlockDependents(runId, stepId);
}

export async function onHumanReviewTimeout(
  runId: string,
  stepId: string,
  userId: string,
): Promise<void> {
  const [step] = await db
    .select({
      id: validationSteps.id,
      status: validationSteps.status,
      artifactId: validationSteps.artifactId,
    })
    .from(validationSteps)
    .where(eq(validationSteps.id, stepId))
    .limit(1);

  if (!step) return;

  if (step.status === 'awaiting_human' && step.artifactId) {
    const [artifact] = await db
      .select({ content: ideaArtifacts.content })
      .from(ideaArtifacts)
      .where(eq(ideaArtifacts.id, step.artifactId))
      .limit(1);
    if (artifact) {
      await runCriticAndHandle(runId, stepId, artifact.content, userId);
      return;
    }
  }

  if (step.status === 'needs_human_decision') {
    await onHumanApproval(runId, stepId, userId);
  }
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
      status: validationSteps.status,
      retryCount: validationSteps.retryCount,
    })
    .from(validationSteps)
    .where(eq(validationSteps.id, stepId))
    .limit(1);

  if (!step) {
    throw new Error('Validation step not found');
  }
  if (step.status !== 'needs_human_decision') {
    throw new Error('Step is not awaiting human decision');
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
      retryCount: step.retryCount + 1,
      status: 'pending',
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

  if (hasCriticalIssue || verdict.verdict !== 'ACCEPT') {
    const mostImportantIssue =
      verdict.issues.find((issue) => issue.severity === 'critical') ?? verdict.issues[0];
    await setStepFailure(
      stepId,
      'quality_reject',
      mostImportantIssue?.description ?? 'Критику нужна доработка этого шага',
    );
  } else {
    await db
      .update(validationSteps)
      .set({
        failureReason: null,
        failureMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(validationSteps.id, stepId));
  }

  await setStepStatus(stepId, 'needs_human_decision');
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

  const sortedSteps = [...allSteps].sort((a, b) => a.stepNumber - b.stepNumber);
  const nextStep = sortedSteps.find((step) => {
    if (step.status !== 'pending') return false;
    const deps = (step.dependsOn as number[]) || [];
    const depsResolved = deps.every((d) => completedNumbers.has(d));
    if (!depsResolved) return false;

    const previousSteps = sortedSteps.filter((candidate) => candidate.stepNumber < step.stepNumber);
    return previousSteps.every(
      (candidate) => candidate.status === 'accepted' || candidate.status === 'skipped',
    );
  });

  if (nextStep) {
    processStep(runId, nextStep.id, run.triggeredBy).catch((err) => {
      console.error(`[pipeline-runner] Error unlocking step ${nextStep.id}:`, err);
    });
  }

  const allResolved = allSteps.every((s) => s.status === 'accepted' || s.status === 'skipped');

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
  status:
    | 'pending'
    | 'running'
    | 'awaiting_human'
    | 'reviewing'
    | 'needs_human_decision'
    | 'accepted'
    | 'rejected'
    | 'escalated'
    | 'skipped',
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
