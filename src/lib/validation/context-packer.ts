import { db } from '@/db';
import { validationSteps, ideaArtifacts, validationRuns, ideas } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { runClaudeAgent } from '@/lib/agents/claude-engine';
import { createToolAdapter } from '@/lib/agents/tool-adapter';
import { getStepDefinition } from './step-definitions';

const PACKER_SYSTEM_PROMPT = [
  'You are an executive analyst creating a one-page validation summary for a go/no-go decision.',
  'You receive artifacts from multiple validation steps.',
  'Your job:',
  '1. Extract 2-3 key metrics/findings from EACH step',
  '2. Highlight red flags and green lights',
  '3. Provide a clear recommendation (but the human makes the final call)',
  '4. Keep it concise — a busy founder should read it in 3 minutes',
  '',
  'Format: markdown with clear sections for each step.',
  'Include a "TL;DR" section at the top with the overall assessment.',
  'Write everything in Russian.',
  'Do NOT use the createIdeaArtifact tool — just return the summary text directly.',
].join('\n');

export interface PackerResult {
  summaryContent: string;
  summaryArtifactId: string;
}

export async function packContext(
  runId: string,
  userId: string,
): Promise<PackerResult> {
  const [run] = await db
    .select({ ideaId: validationRuns.ideaId })
    .from(validationRuns)
    .where(eq(validationRuns.id, runId))
    .limit(1);

  if (!run) throw new Error(`Validation run not found: ${runId}`);

  const [idea] = await db
    .select({
      title: ideas.title,
      description: ideas.description,
      goalText: ideas.goalText,
      workspaceId: ideas.workspaceId,
    })
    .from(ideas)
    .where(eq(ideas.id, run.ideaId))
    .limit(1);

  if (!idea) throw new Error(`Idea not found for run: ${runId}`);

  const allSteps = await db
    .select()
    .from(validationSteps)
    .where(eq(validationSteps.runId, runId));

  const acceptedSteps = allSteps.filter(
    (s) => (s.status === 'accepted' || s.status === 'skipped') && s.artifactId,
  );

  const artifactIds = acceptedSteps
    .map((s) => s.artifactId)
    .filter((id): id is string => id !== null);

  let artifactSections = '';

  if (artifactIds.length > 0) {
    const artifacts = await db
      .select({
        id: ideaArtifacts.id,
        title: ideaArtifacts.title,
        content: ideaArtifacts.content,
      })
      .from(ideaArtifacts)
      .where(inArray(ideaArtifacts.id, artifactIds));

    const sections = acceptedSteps
      .sort((a, b) => a.stepNumber - b.stepNumber)
      .map((step) => {
        const artifact = artifacts.find((a) => a.id === step.artifactId);
        const stepDef = getStepDefinition(step.stepNumber);
        const title = stepDef?.title ?? step.stepTag;
        const status = step.status === 'skipped' ? ' (пропущен)' : '';

        if (!artifact) return `## Шаг ${step.stepNumber}: ${title}${status}\n\n_Артефакт отсутствует_`;
        return `## Шаг ${step.stepNumber}: ${title}${status}\n\n${artifact.content}`;
      });

    artifactSections = sections.join('\n\n---\n\n');
  }

  const skippedSteps = allSteps.filter(
    (s) => s.status === 'skipped' || s.status === 'rejected' || s.status === 'escalated',
  );

  const skippedNote =
    skippedSteps.length > 0
      ? `\n\n## Пропущенные/отклонённые шаги\n${skippedSteps
          .map((s) => {
            const def = getStepDefinition(s.stepNumber);
            return `- Шаг ${s.stepNumber} (${def?.title ?? s.stepTag}): ${s.status}`;
          })
          .join('\n')}`
      : '';

  const userMessage = [
    `# Идея: ${idea.title}`,
    idea.description ? `\nОписание: ${idea.description}` : '',
    idea.goalText ? `\nGoal: ${idea.goalText}` : '',
    `\n# Артефакты валидации\n\n${artifactSections}`,
    skippedNote,
    '\n---\nСоздай одностраничное executive summary для принятия go/no-go решения.',
  ]
    .filter(Boolean)
    .join('\n');

  const toolAdapter = createToolAdapter({
    ideaId: run.ideaId,
    taskId: runId,
    userId,
    workspaceId: idea.workspaceId,
  });

  const summaryContent = await runClaudeAgent({
    systemPrompt: PACKER_SYSTEM_PROMPT,
    userMessage,
    claudeTools: [],
    internalFunctions: [],
    toolAdapter,
  });

  const [summaryArtifact] = await db
    .insert(ideaArtifacts)
    .values({
      ideaId: run.ideaId,
      title: 'Validation Summary — Executive Brief',
      content: summaryContent,
      artifactType: 'brief',
      authorType: 'agent',
      authorId: userId,
    })
    .returning({ id: ideaArtifacts.id });

  await db
    .update(validationRuns)
    .set({ summaryArtifactId: summaryArtifact.id, updatedAt: new Date() })
    .where(eq(validationRuns.id, runId));

  return {
    summaryContent,
    summaryArtifactId: summaryArtifact.id,
  };
}
