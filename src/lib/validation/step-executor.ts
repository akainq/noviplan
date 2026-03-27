import { db } from '@/db';
import {
  validationSteps,
  validationStepArtifacts,
  validationRuns,
  ideaArtifacts,
  ideaComments,
  ideas,
} from '@/db/schema';
import { eq, and, inArray, desc } from 'drizzle-orm';
import { runLlmAgent } from '@/lib/agents/llm-router';
import { createToolAdapter } from '@/lib/agents/tool-adapter';
import { resolveProviderTools } from '@/lib/agents/tool-resolver';
import { getStepDefinition, type ChecklistItem, type StepDefinition } from './step-definitions';
import type { CriticVerdict } from '@/lib/validators';
import {
  buildExternalSourcesGuidance,
  resolveStepToolIds,
} from './tool-mapping';
import { resolveValidationLlmConfig } from './llm-config';
import { resolveValidationStepRolePolicy } from './step-llm-policy';
import { buildPreResearchContext } from './pre-research';

export interface ExecuteStepResult {
  artifactId: string;
  artifactContent: string;
}

interface ExtractedHypotheses {
  core: string | null;
  alternatives: string[];
}

interface IdeaFullContext {
  domainLabel: string;
  geographyLabel: string;
  hypotheses: ExtractedHypotheses;
  humanArtifacts: Array<{ title: string; content: string; artifactType: string | null }>;
  humanComments: string[];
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

  const llmConfig = await resolveValidationLlmConfig(runWithIdea.workspaceId);
  const policy = resolveValidationStepRolePolicy(stepDef.tag, 'executor');
  const provider = policy.provider ?? llmConfig.provider;
  const executorToolIds = resolveStepToolIds(
    stepDef,
    'executor',
    provider,
    policy.toolPolicy,
  );
  const providerTools = resolveProviderTools(provider, executorToolIds);
  if (providerTools.warnings.length > 0) {
    console.warn(
      `[validation][executor][${stepDef.tag}] tool routing warnings: ${providerTools.warnings.join('; ')}`,
    );
  }
  const externalSourcesGuidance = buildExternalSourcesGuidance(stepDef);
  const ideaContext = await buildIdeaFullContext(runWithIdea.ideaId);

  const systemPrompt = buildExecutorSystemPrompt(stepDef, externalSourcesGuidance, ideaContext);
  const baseUserMessage = buildExecutorUserMessage({
    ideaTitle: runWithIdea.title,
    ideaDescription: runWithIdea.description,
    ideaGoal: runWithIdea.goalText,
    executorPrompt: interpolatePrompt(stepDef.executorPrompt, runWithIdea.title, ideaContext),
    checklist: stepDef.checklist,
    externalSourcesGuidance,
    dependencyContext,
    ideaContext,
    stepDef,
    previousFeedback,
    userFeedback: userFeedback ?? null,
    retryCount: step.retryCount,
  });
  const preResearchContext = await buildPreResearchContext({
    provider,
    role: 'executor',
    stepTag: stepDef.tag,
    stepTitle: stepDef.title,
    ideaTitle: runWithIdea.title,
    ideaDescription: runWithIdea.description,
    ideaGoal: runWithIdea.goalText,
    externalSourcesGuidance,
    requestedToolIds: executorToolIds,
    taskPrompt: stepDef.executorPrompt,
    toolAdapter,
  });
  const userMessage = preResearchContext
    ? `${baseUserMessage}\n\n${preResearchContext}`
    : baseUserMessage;

  const result = await runLlmAgent({
    provider,
    systemPrompt,
    userMessage,
    claudeTools: providerTools.claudeTools,
    useGoogleSearch: providerTools.useGoogleSearch,
    internalFunctions: [],
    toolAdapter,
    model: policy.model ?? llmConfig.model,
    maxTokens: policy.maxTokens ?? getExecutorMaxTokens(stepDef.tag),
  });

  const latestArtifactForStep = await getLatestLinkedArtifact(stepId);

  if (latestArtifactForStep) {
    await db
      .update(ideaArtifacts)
      .set({
        title: stepDef.title,
        content: result,
        updatedAt: new Date(),
      })
      .where(eq(ideaArtifacts.id, latestArtifactForStep.id));

    await linkStepArtifact(stepId, latestArtifactForStep.id);
    return {
      artifactId: latestArtifactForStep.id,
      artifactContent: result,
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
  stepDef: StepDefinition,
  externalSourcesGuidance: string,
  ideaContext: IdeaFullContext,
): string {
  return [
    `Ты senior-аналитик validation pipeline и выполняешь шаг "${stepDef.title}" (${stepDef.tag}).`,
    `Домен проекта: ${ideaContext.domainLabel}. География по умолчанию: ${ideaContext.geographyLabel}.`,
    'Твоя цель: выдать максимально прикладной, проверяемый и пригодный для решения go/no-go результат.',
    'Используй предоставленные в контексте пользовательские артефакты и комментарии как входные данные.',
    'Используй web search/web fetch для подтверждения ключевых фактов и метрик.',
    externalSourcesGuidance
      ? 'Триангуляция обязательна: каждую ключевую числовую метрику подтверждай минимум двумя независимыми источниками, если это возможно.'
      : '',
    'Форматируй ответ по разделам чеклиста: на каждый критерий должен быть отдельный блок с фактами и ссылками.',
    'Если данных недостаточно, явно помечай это как ограничение, а не выдумывай факты.',
    'Пиши на русском языке.',
    'Верни финальный markdown-артефакт в ответе.',
  ].join(' ');
}

interface UserMessageParams {
  ideaTitle: string;
  ideaDescription: string | null;
  ideaGoal: string | null;
  executorPrompt: string;
  checklist: ChecklistItem[];
  externalSourcesGuidance: string;
  dependencyContext: string | null;
  ideaContext: IdeaFullContext;
  stepDef: StepDefinition;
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

  parts.push(`\nДомен: ${params.ideaContext.domainLabel}`);
  parts.push(`География по умолчанию: ${params.ideaContext.geographyLabel}`);

  if (params.ideaContext.hypotheses.core || params.ideaContext.hypotheses.alternatives.length > 0) {
    parts.push('\n## Гипотезы идеи');
    if (params.ideaContext.hypotheses.core) {
      parts.push(`Основная гипотеза: ${params.ideaContext.hypotheses.core}`);
    }
    if (params.ideaContext.hypotheses.alternatives.length > 0) {
      parts.push('Альтернативные гипотезы:');
      for (const alt of params.ideaContext.hypotheses.alternatives) {
        parts.push(`- ${alt}`);
      }
    }
  }

  if (params.ideaContext.humanArtifacts.length > 0) {
    parts.push('\n## Пользовательские артефакты (используй как входные данные)');
    for (const artifact of params.ideaContext.humanArtifacts) {
      parts.push(
        `### ${artifact.title}${artifact.artifactType ? ` [${artifact.artifactType}]` : ''}\n${trimForPrompt(artifact.content, 1800)}`,
      );
    }
  }

  if (params.ideaContext.humanComments.length > 0) {
    parts.push('\n## Комментарии пользователя (дополнительный контекст)');
    for (const comment of params.ideaContext.humanComments) {
      parts.push(`- ${comment}`);
    }
  }

  parts.push(`\n## Задание\n${params.executorPrompt}`);
  parts.push('\n## Чеклист, который будет проверять критик');
  for (const item of params.checklist) {
    parts.push(`- ${item.id}: ${item.description}`);
  }

  if (params.externalSourcesGuidance) {
    parts.push(
      `\n## Обязательные источники/каналы проверки для этого шага\n${params.externalSourcesGuidance}`,
    );
  }

  if (params.dependencyContext) {
    parts.push(`\n## Контекст из предыдущих шагов\n${params.dependencyContext}`);
  }

  if (params.previousFeedback && params.retryCount > 0) {
    parts.push(buildRetryBlock(params.previousFeedback, params.stepDef, params.retryCount));
  }
  if (params.userFeedback && params.userFeedback.trim().length > 0) {
    parts.push(`\n## Комментарий пользователя для доработки\n${params.userFeedback}`);
    const structuredCorrections = extractStructuredCorrections(params.userFeedback);
    if (structuredCorrections.length > 0) {
      parts.push('\n## Авторитетные корректировки от пользователя (приоритет выше эвристик)');
      for (const item of structuredCorrections) {
        parts.push(`- Критерий: ${item.criterion}`);
        parts.push(`  Факт: ${item.fact}`);
        parts.push(`  Источник: ${item.source}`);
      }
    }
  }

  return parts.join('\n');
}

function buildRetryBlock(
  feedback: CriticVerdict,
  stepDef: StepDefinition,
  retryCount: number,
): string {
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
    lines.push('\n### Подсказки для исправления проваленных критериев:');
    for (const criterionId of feedback.retry_context.focus_only) {
      const hint = stepDef.retryHintByCriterion[criterionId];
      if (hint) {
        lines.push(`- ${criterionId}: ${hint}`);
      }
    }
  }

  if (retryCount >= 2) {
    lines.push(
      '\n### Финальная попытка\nЭто последняя попытка. Сконцентрируйся только на проваленных критериях и дай проверяемые факты со ссылками.',
    );
  }

  return lines.join('\n');
}

function interpolatePrompt(template: string, ideaTitle: string, ideaContext: IdeaFullContext): string {
  const replacements: Array<[string, string]> = [
    ['[X]', ideaTitle],
    ['[продукт]', ideaTitle],
    ['[продукт/тему]', ideaTitle],
    ['[product]', ideaTitle],
    ['[Y]', ideaContext.domainLabel],
    ['[ниша]', ideaContext.domainLabel],
    ['[тип бизнеса]', ideaContext.domainLabel],
    ['[рынок/география]', ideaContext.geographyLabel],
    ['[география]', ideaContext.geographyLabel],
  ];

  let output = template;
  for (const [token, value] of replacements) {
    output = output.split(token).join(value);
  }
  return output;
}

function extractStructuredCorrections(text: string): Array<{ criterion: string; fact: string; source: string }> {
  const regex = /Критерий:\s*([\s\S]+?)\n\s*Факт:\s*([\s\S]+?)\n\s*Источник:\s*([\s\S]+?)(?:\n|$)/gm;
  const matches: Array<{ criterion: string; fact: string; source: string }> = [];
  let match = regex.exec(text);

  while (match) {
    matches.push({
      criterion: match[1].trim(),
      fact: match[2].trim(),
      source: match[3].trim(),
    });
    match = regex.exec(text);
  }

  return matches;
}

async function buildIdeaFullContext(ideaId: string): Promise<IdeaFullContext> {
  const [idea] = await db
    .select({
      title: ideas.title,
      description: ideas.description,
      goalText: ideas.goalText,
    })
    .from(ideas)
    .where(eq(ideas.id, ideaId))
    .limit(1);

  const [artifacts, comments] = await Promise.all([
    db
      .select({
        title: ideaArtifacts.title,
        content: ideaArtifacts.content,
        artifactType: ideaArtifacts.artifactType,
      })
      .from(ideaArtifacts)
      .where(and(eq(ideaArtifacts.ideaId, ideaId), eq(ideaArtifacts.authorType, 'human')))
      .orderBy(desc(ideaArtifacts.updatedAt))
      .limit(5),
    db
      .select({ content: ideaComments.content })
      .from(ideaComments)
      .where(and(eq(ideaComments.ideaId, ideaId), eq(ideaComments.authorType, 'human')))
      .orderBy(desc(ideaComments.updatedAt))
      .limit(8),
  ]);

  const baseText = [idea?.title ?? '', idea?.description ?? '', idea?.goalText ?? ''].join('\n');

  return {
    domainLabel: detectDomain(baseText),
    geographyLabel: detectGeography(baseText),
    hypotheses: extractHypotheses(idea?.description ?? null),
    humanArtifacts: artifacts.map((a) => ({
      title: a.title,
      content: a.content,
      artifactType: a.artifactType,
    })),
    humanComments: comments.map((c) => trimForPrompt(c.content, 500)),
  };
}

function extractHypotheses(description: string | null): ExtractedHypotheses {
  if (!description || description.trim().length === 0) {
    return { core: null, alternatives: [] };
  }

  const lines = description
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  let core: string | null = null;
  const alternatives: string[] = [];
  let inAlternatives = false;

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (lower.includes('основная гипотез')) {
      const cleaned = line.replace(/^[^:]*:\s*/u, '').trim();
      core = cleaned.length > 0 && cleaned !== line ? cleaned : core;
      inAlternatives = false;
      continue;
    }

    if (lower.includes('альтернативные гипотез')) {
      inAlternatives = true;
      continue;
    }

    if (!core && /^(☐|\[?\d+\]?[\.\)]|-)\s+/u.test(line) && !inAlternatives) {
      // no-op, this may still be a generic list
    }

    if (inAlternatives) {
      const alt = line
        .replace(/^(☐|\[?\d+\]?[\.\)]|-)\s*/u, '')
        .trim();
      if (alt.length > 0) {
        alternatives.push(alt);
      }
      continue;
    }

    if (!core && line.length > 40 && lower.includes('готовы платить')) {
      core = line;
    }
  }

  const uniqueAlternatives = Array.from(new Set(alternatives)).slice(0, 6);
  return { core, alternatives: uniqueAlternatives };
}

function detectDomain(text: string): string {
  const source = text.toLowerCase();
  const checks: Array<{ label: string; keywords: string[] }> = [
    { label: 'aerospace', keywords: ['aerospace', 'new space', 'ракет', 'косм', 'telemetry', 'payload'] },
    { label: 'edtech', keywords: ['education', 'edtech', 'университет', 'обучен', 'stem'] },
    { label: 'fintech', keywords: ['fintech', 'banking', 'payment', 'платеж', 'банк'] },
    { label: 'healthtech', keywords: ['health', 'med', 'clinic', 'мед', 'здоров'] },
    { label: 'saas', keywords: ['saas', 'b2b', 'software', 'platform', 'приложен'] },
  ];

  for (const check of checks) {
    if (check.keywords.some((kw) => source.includes(kw))) {
      return check.label;
    }
  }

  return 'general_b2b';
}

function detectGeography(text: string): string {
  const source = text.toLowerCase();
  if (source.includes('сша') || source.includes('usa') || source.includes('united states')) return 'США';
  if (source.includes('eu') || source.includes('европ')) return 'Европа';
  if (source.includes('росс') || source.includes('рф')) return 'Россия';
  if (source.includes('cis') || source.includes('снг')) return 'СНГ';
  if (source.includes('global') || source.includes('глобал')) return 'Глобально';
  return 'Глобально';
}

function trimForPrompt(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}\n...[обрезано для лимита контекста]`;
}

function getExecutorMaxTokens(tag: StepDefinition['tag']): number {
  if (tag === 'tam_sam_som' || tag === 'competitors' || tag === 'demand_signals') {
    return 6144;
  }
  return 4096;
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
    return `### Шаг ${step?.stepNumber}: ${a.title}\n${trimForPrompt(a.content, 2500)}`;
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
