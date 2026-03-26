import { db } from '@/db';
import {
  validationSteps,
  validationStepArtifacts,
  validationRuns,
  ideaArtifacts,
  ideas,
} from '@/db/schema';
import { eq, and, inArray, desc } from 'drizzle-orm';
import { runClaudeAgent } from '@/lib/agents/claude-engine';
import { createToolAdapter } from '@/lib/agents/tool-adapter';
import { buildClaudeToolsArray } from '@/lib/agents/claude-tool-defs';
import { getStepDefinition } from './step-definitions';
import type { CriticVerdict } from '@/lib/validators';
import {
  buildExternalSourcesGuidance,
  resolveStepClaudeToolIds,
} from './tool-mapping';

export interface ExecuteStepResult {
  artifactId: string;
  artifactContent: string;
}

export async function executeStep(
  stepId: string,
  userId: string,
  previousFeedback?: CriticVerdict | null,
  userFeedback?: string | null,
): Promise<ExecuteStepResult> {
  const [step] = await db
    .select()
    .from(validationSteps)
    .where(eq(validationSteps.id, stepId))
    .limit(1);

  if (!step) throw new Error(`Validation step not found: ${stepId}`);

  const [runWithIdea] = await db
    .select({
      ideaId: ideas.id,
      title: ideas.title,
      description: ideas.description,
      goalText: ideas.goalText,
      workspaceId: ideas.workspaceId,
    })
    .from(validationRuns)
    .innerJoin(ideas, eq(validationRuns.ideaId, ideas.id))
    .where(eq(validationRuns.id, step.runId))
    .limit(1);

  if (!runWithIdea) throw new Error(`Idea not found for run: ${step.runId}`);

  const stepDef = getStepDefinition(step.stepNumber);
  if (!stepDef) throw new Error(`No definition for step ${step.stepNumber}`);

  const dependencyContext = await buildDependencyContext(step.runId, stepDef.dependsOn);

  const toolAdapter = createToolAdapter({
    ideaId: runWithIdea.ideaId,
    taskId: stepId,
    userId,
    workspaceId: runWithIdea.workspaceId,
  });

  const executorToolIds = resolveStepClaudeToolIds(stepDef, 'executor');
  const claudeTools = buildClaudeToolsArray(executorToolIds);
  const externalSourcesGuidance = buildExternalSourcesGuidance(stepDef);

  const systemPrompt = buildExecutorSystemPrompt(stepDef.title, externalSourcesGuidance);
  const userMessage = buildExecutorUserMessage({
    ideaTitle: runWithIdea.title,
    ideaDescription: runWithIdea.description,
    ideaGoal: runWithIdea.goalText,
    executorPrompt: stepDef.executorPrompt,
    externalSourcesGuidance,
    dependencyContext,
    previousFeedback,
    userFeedback: userFeedback ?? null,
    retryCount: step.retryCount,
  });

  const result = await runClaudeAgent({
    systemPrompt,
    userMessage,
    claudeTools,
    internalFunctions: ['createIdeaArtifact', 'listIdeaArtifacts'],
    toolAdapter,
  });

  const latestArtifactForStep = await getLatestLinkedArtifact(stepId);

  if (latestArtifactForStep) {
    await linkStepArtifact(stepId, latestArtifactForStep.id);
    return {
      artifactId: latestArtifactForStep.id,
      artifactContent: latestArtifactForStep.content,
    };
  }

  const [created] = await db
    .insert(ideaArtifacts)
    .values({
      ideaId: runWithIdea.ideaId,
      ideaTaskId: null,
      title: stepDef.title,
      content: result,
      artifactType: stepDef.outputArtifactType,
      authorType: 'agent',
      authorId: userId,
    })
    .returning({ id: ideaArtifacts.id });

  await linkStepArtifact(stepId, created.id);

  return { artifactId: created.id, artifactContent: result };
}

function buildExecutorSystemPrompt(
  stepTitle: string,
  externalSourcesGuidance: string,
): string {
  return [
    `You are an expert business analyst performing the "${stepTitle}" step of a hypothesis validation pipeline.`,
    'Your task is to produce a thorough, data-driven analysis based on the provided instructions.',
    'Use web search to find real data, statistics, and sources.',
    externalSourcesGuidance
      ? 'Prioritize triangulation: verify key numbers from at least two independent sources where possible.'
      : '',
    'Always cite your sources with URLs.',
    'Write your output in Russian.',
    'Save your analysis as an artifact using the createIdeaArtifact tool.',
  ].join(' ');
}

interface UserMessageParams {
  ideaTitle: string;
  ideaDescription: string | null;
  ideaGoal: string | null;
  executorPrompt: string;
  externalSourcesGuidance: string;
  dependencyContext: string | null;
  previousFeedback?: CriticVerdict | null;
  userFeedback?: string | null;
  retryCount: number;
}

function buildExecutorUserMessage(params: UserMessageParams): string {
  const parts: string[] = [
    `# Идея: ${params.ideaTitle}`,
  ];

  if (params.ideaDescription) {
    parts.push(`\nОписание: ${params.ideaDescription}`);
  }
  if (params.ideaGoal) {
    parts.push(`\nGoal: ${params.ideaGoal}`);
  }

  parts.push(`\n## Задание\n${params.executorPrompt}`);
  if (params.externalSourcesGuidance) {
    parts.push(
      `\n## Обязательные источники/каналы проверки для этого шага\n${params.externalSourcesGuidance}`,
    );
  }

  if (params.dependencyContext) {
    parts.push(`\n## Контекст из предыдущих шагов\n${params.dependencyContext}`);
  }

  if (params.previousFeedback && params.retryCount > 0) {
    parts.push(buildRetryBlock(params.previousFeedback));
  }
  if (params.userFeedback && params.userFeedback.trim().length > 0) {
    parts.push(`\n## Комментарий пользователя для доработки\n${params.userFeedback}`);
  }

  return parts.join('\n');
}

function buildRetryBlock(feedback: CriticVerdict): string {
  const lines: string[] = [
    '\n## ВАЖНО: Доработка по результатам проверки',
    `Предыдущая оценка: ${feedback.score}/1.0`,
    '\n### Проблемы, которые нужно исправить:',
  ];

  for (const issue of feedback.issues) {
    lines.push(`- **[${issue.severity}]** ${issue.description} (поле: ${issue.field})`);
  }

  if (feedback.suggestions.length > 0) {
    lines.push('\n### Рекомендации:');
    for (const s of feedback.suggestions) {
      lines.push(`- ${s}`);
    }
  }

  if (feedback.retry_context.focus_only.length > 0) {
    lines.push(
      `\n**Фокус доработки:** исправь ТОЛЬКО эти пункты: ${feedback.retry_context.focus_only.join(', ')}. Остальное не трогай.`,
    );
  }

  return lines.join('\n');
}

async function buildDependencyContext(
  runId: string,
  dependsOn: number[],
): Promise<string | null> {
  if (dependsOn.length === 0) return null;

  const depSteps = await db
    .select({
      stepNumber: validationSteps.stepNumber,
      stepTag: validationSteps.stepTag,
      stepId: validationSteps.id,
    })
    .from(validationSteps)
    .where(
      and(
        eq(validationSteps.runId, runId),
        inArray(validationSteps.stepNumber, dependsOn),
      ),
    );

  const depStepIds = depSteps.map((s) => s.stepId);

  if (depStepIds.length === 0) return null;

  const links = await db
    .select({
      stepId: validationStepArtifacts.stepId,
      artifactId: validationStepArtifacts.artifactId,
      createdAt: validationStepArtifacts.createdAt,
    })
    .from(validationStepArtifacts)
    .where(inArray(validationStepArtifacts.stepId, depStepIds))
    .orderBy(desc(validationStepArtifacts.createdAt));

  if (links.length === 0) return null;

  const latestLinkByStep = new Map<string, { artifactId: string }>();
  for (const link of links) {
    if (!latestLinkByStep.has(link.stepId)) {
      latestLinkByStep.set(link.stepId, { artifactId: link.artifactId });
    }
  }

  const artifactIds = [...latestLinkByStep.values()].map((l) => l.artifactId);

  const artifacts = await db
    .select({
      id: ideaArtifacts.id,
      title: ideaArtifacts.title,
      content: ideaArtifacts.content,
    })
    .from(ideaArtifacts)
    .where(inArray(ideaArtifacts.id, artifactIds));

  if (artifacts.length === 0) return null;

  const sections = artifacts.map((a) => {
    const step = depSteps.find((s) => latestLinkByStep.get(s.stepId)?.artifactId === a.id);
    return `### Шаг ${step?.stepNumber}: ${a.title}\n${a.content}`;
  });

  return sections.join('\n\n---\n\n');
}

async function getLatestLinkedArtifact(stepId: string): Promise<{ id: string; content: string } | null> {
  const [linkedArtifact] = await db
    .select({
      id: ideaArtifacts.id,
      content: ideaArtifacts.content,
    })
    .from(validationStepArtifacts)
    .innerJoin(ideaArtifacts, eq(validationStepArtifacts.artifactId, ideaArtifacts.id))
    .where(eq(validationStepArtifacts.stepId, stepId))
    .orderBy(desc(validationStepArtifacts.createdAt))
    .limit(1);

  return linkedArtifact ?? null;
}

async function linkStepArtifact(stepId: string, artifactId: string): Promise<void> {
  await db.insert(validationStepArtifacts).values({
    stepId,
    artifactId,
  });

  // Keep legacy field populated for backward compatibility.
  await db
    .update(validationSteps)
    .set({ artifactId, updatedAt: new Date() })
    .where(eq(validationSteps.id, stepId));
}
