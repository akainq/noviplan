import { db } from '@/db';
import { validationRuns, validationSteps, ideas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { STEP_DEFINITIONS, type StepDefinition } from './step-definitions';

export interface DispatchResult {
  runId: string;
  startingStepIds: string[];
  allStepIds: string[];
}

export async function createValidationRun(
  ideaId: string,
  userId: string,
): Promise<DispatchResult> {
  const [idea] = await db
    .select({ id: ideas.id, title: ideas.title })
    .from(ideas)
    .where(eq(ideas.id, ideaId))
    .limit(1);

  if (!idea) {
    throw new Error(`Idea not found: ${ideaId}`);
  }

  const [run] = await db
    .insert(validationRuns)
    .values({
      ideaId,
      triggeredBy: userId,
      status: 'running',
    })
    .returning({ id: validationRuns.id });

  const stepRows = STEP_DEFINITIONS.map((def: StepDefinition) => ({
    runId: run.id,
    stepNumber: def.stepNumber,
    stepTag: def.tag,
    stepType: def.stepType as 'human_agent' | 'pure_agent',
    status: 'pending' as const,
    dependsOn: def.dependsOn,
    retryCount: 0,
    maxRetries: 1,
  }));

  const insertedSteps = await db
    .insert(validationSteps)
    .values(stepRows)
    .returning({ id: validationSteps.id, stepNumber: validationSteps.stepNumber });

  const startingStepNumbers = new Set(
    STEP_DEFINITIONS.filter((d) => d.dependsOn.length === 0).map((d) => d.stepNumber),
  );

  const startingStepIds = insertedSteps
    .filter((s) => startingStepNumbers.has(s.stepNumber))
    .map((s) => s.id);

  const allStepIds = insertedSteps.map((s) => s.id);

  return { runId: run.id, startingStepIds, allStepIds };
}
