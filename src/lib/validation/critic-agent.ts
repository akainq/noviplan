import { db } from '@/db';
import { ideas, validationReviews, validationSteps } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { runLlmAgent } from '@/lib/agents/llm-router';
import { createToolAdapter } from '@/lib/agents/tool-adapter';
import { resolveProviderTools } from '@/lib/agents/tool-resolver';
import { criticVerdictSchema, type CriticVerdict } from '@/lib/validators';
import { getStepDefinition, type ChecklistItem } from './step-definitions';
import {
  buildExternalSourcesGuidance,
  resolveStepToolIds,
} from './tool-mapping';
import { resolveValidationLlmConfig } from './llm-config';
import { resolveValidationStepRolePolicy } from './step-llm-policy';
import { buildPreResearchContext } from './pre-research';

const ACCEPT_THRESHOLD = 0.8;

export interface CriticEvaluationResult {
  verdict: CriticVerdict;
  hasCriticalIssue: boolean;
}

export async function evaluateStep(
  stepId: string,
  artifactContent: string,
  userId: string,
  workspaceId: string,
  ideaId: string,
): Promise<CriticEvaluationResult> {
  const [step] = await db
    .select()
    .from(validationSteps)
    .where(eq(validationSteps.id, stepId))
    .limit(1);

  if (!step) throw new Error(`Validation step not found: ${stepId}`);

  const stepDef = getStepDefinition(step.stepNumber);
  if (!stepDef) throw new Error(`No definition for step ${step.stepNumber}`);

  const previousReview = await loadPreviousReview(stepId, step.retryCount);

  const toolAdapter = createToolAdapter({
    ideaId,
    taskId: stepId,
    userId,
    workspaceId,
  });

  const llmConfig = await resolveValidationLlmConfig(workspaceId);
  const policy = resolveValidationStepRolePolicy(stepDef.tag, 'critic');
  const provider = policy.provider ?? llmConfig.provider;
  const criticToolIds = resolveStepToolIds(stepDef, 'critic', provider, policy.toolPolicy);
  const providerTools = resolveProviderTools(provider, criticToolIds);
  if (providerTools.warnings.length > 0) {
    console.warn(
      `[validation][critic][${stepDef.tag}] tool routing warnings: ${providerTools.warnings.join('; ')}`,
    );
  }
  const externalSourcesGuidance = buildExternalSourcesGuidance(stepDef);
  const [idea] = await db
    .select({
      title: ideas.title,
      description: ideas.description,
      goalText: ideas.goalText,
    })
    .from(ideas)
    .where(eq(ideas.id, ideaId))
    .limit(1);
  const ideaTitle = idea?.title ?? 'продукт';
  const ideaBaseText = [idea?.title ?? '', idea?.description ?? '', idea?.goalText ?? ''].join('\n');
  const domainLabel = detectDomain(ideaBaseText);
  const geographyLabel = detectGeography(ideaBaseText);

  const systemPrompt = buildCriticSystemPrompt(stepDef.checklist, externalSourcesGuidance);
  const baseUserMessage = buildCriticUserMessage({
    ideaTitle,
    ideaDescription: idea?.description ?? null,
    ideaGoal: idea?.goalText ?? null,
    stepTitle: stepDef.title,
    criticPrompt: interpolatePrompt(stepDef.criticPrompt, ideaTitle, domainLabel, geographyLabel),
    checklist: stepDef.checklist,
    externalSourcesGuidance,
    artifactContent,
    attemptNumber: step.retryCount + 1,
    previousReview,
  });
  const preResearchContext = await buildPreResearchContext({
    provider,
    role: 'critic',
    stepTag: stepDef.tag,
    stepTitle: stepDef.title,
    ideaTitle,
    ideaDescription: idea?.description ?? null,
    ideaGoal: idea?.goalText ?? null,
    externalSourcesGuidance,
    requestedToolIds: criticToolIds,
    taskPrompt: stepDef.criticPrompt,
    artifactContent,
    toolAdapter,
  });
  const userMessage = preResearchContext
    ? `${baseUserMessage}\n\n${preResearchContext}`
    : baseUserMessage;

  const rawResult = await runLlmAgent({
    provider,
    systemPrompt,
    userMessage,
    claudeTools: providerTools.claudeTools,
    useGoogleSearch: providerTools.useGoogleSearch,
    internalFunctions: [],
    toolAdapter,
    model: policy.model ?? llmConfig.model,
    maxTokens: policy.maxTokens ?? 2048,
  });

  const verdict = parseVerdict(rawResult, stepDef.checklist, step.retryCount + 1);

  await db.insert(validationReviews).values({
    stepId,
    attemptNumber: verdict.retry_context.attempt,
    verdict: verdict.verdict,
    score: verdict.score,
    checklistResult: verdict.checklist,
    issues: verdict.issues,
    suggestions: verdict.suggestions,
    focusOnly: verdict.retry_context.focus_only,
  });

  const hasCriticalIssue = verdict.issues.some((i) => i.severity === 'critical');

  return { verdict, hasCriticalIssue };
}

function buildCriticSystemPrompt(
  checklist: ChecklistItem[],
  externalSourcesGuidance: string,
): string {
  const checklistStr = checklist.map((c) => `- ${c.id}: ${c.description}`).join('\n');

  return [
    'Ты строгий ревьюер качества валидационного пайплайна гипотез.',
    'Ты оцениваешь артефакт исполнителя по заданному чеклисту, релевантности идее и проверяемости фактов.',
    'Твоя задача не переписывать артефакт, а выдать объективный вердикт с четкими причинами.',
    '',
    'КРИТЕРИИ ЧЕКЛИСТА:',
    checklistStr,
    '',
    externalSourcesGuidance
      ? 'РЕЖИМ ВНЕШНЕЙ ВЕРИФИКАЦИИ: для ключевых фактов сделай точечную проверку во внешних источниках до выставления score.'
      : 'РЕЖИМ ВНЕШНЕЙ ВЕРИФИКАЦИИ: если инструменты ограничены, оцени внутреннюю непротиворечивость и проверяемость ссылок в артефакте.',
    externalSourcesGuidance
      ? 'Если верификация обнаружила конфликт или недоказанность, явно отрази это в issues/suggestions.'
      : '',
    '',
    'ПРОВЕРКА РЕЛЕВАНТНОСТИ:',
    '- Проверь, что артефакт действительно про продукт и рынок исходной идеи, а не про похожую тему.',
    '- Снимай баллы за подмену объекта анализа или географии.',
    '',
    'SCORING:',
    `- Score от 0.0 до 1.0. Порог ACCEPT: >= ${ACCEPT_THRESHOLD}`,
    '- Каждый пункт чеклиста влияет равномерно',
    '',
    'SEVERITY УРОВНИ:',
    '- minor: стиль/формат/незначительные упущения, исправляется быстро',
    '- major: недостаток данных, источников, доказательности',
    '- critical: противоречия, нерелевантность идее, неприемлемые риски',
    '',
    'Ты ОБЯЗАН вернуть только валидный JSON по схеме:',
    '{',
    '  "verdict": "ACCEPT" | "REVISE" | "REJECT",',
    '  "score": number (0-1),',
    '  "checklist": { "criterion_id": true/false, ... },',
    '  "issues": [{ "field": string, "severity": "minor"|"major"|"critical", "description": string, "location": string }],',
    '  "suggestions": [string],',
    '  "retry_context": { "attempt": number, "max_attempts": 2, "prev_score": number|null, "focus_only": [string] }',
    '}',
    '',
    'Правила:',
    '- Если score >= 0.8 и нет critical issues -> ACCEPT',
    '- Если score < 0.8, но проблемы исправимы -> REVISE',
    '- Если критические противоречия/нерелевантность/критические риски -> REJECT',
    '- focus_only должен включать только проваленные критерии чеклиста',
    '- descriptions и suggestions пиши на русском',
    '- Верни ТОЛЬКО JSON, без markdown и лишнего текста',
  ].join('\n');
}

interface CriticUserMessageParams {
  ideaTitle: string;
  ideaDescription: string | null;
  ideaGoal: string | null;
  stepTitle: string;
  criticPrompt: string;
  checklist: ChecklistItem[];
  externalSourcesGuidance: string;
  artifactContent: string;
  attemptNumber: number;
  previousReview?: CriticVerdict | null;
}

function buildCriticUserMessage(params: CriticUserMessageParams): string {
  const hypotheses = extractHypotheses(params.ideaDescription);
  const parts: string[] = [
    `# Идея: ${params.ideaTitle}`,
    params.ideaDescription ? `\nОписание идеи: ${params.ideaDescription}` : '',
    params.ideaGoal ? `\nЦель идеи: ${params.ideaGoal}` : '',
    hypotheses.core ? `\nОсновная гипотеза: ${hypotheses.core}` : '',
    hypotheses.alternatives.length > 0
      ? `\nАльтернативные гипотезы:\n${hypotheses.alternatives.map((h) => `- ${h}`).join('\n')}`
      : '',
    `# Проверка шага: ${params.stepTitle}`,
    `\n## Инструкция проверки критика\n${params.criticPrompt}`,
    `\n## Чеклист проверки`,
    ...params.checklist.map((item) => `- ${item.id}: ${item.description}`),
    params.externalSourcesGuidance
      ? `\n## Источники для внешней верификации\n${params.externalSourcesGuidance}`
      : '',
    `\n## Артефакт для проверки\n${trimForPrompt(params.artifactContent, 8000)}`,
  ];

  if (params.previousReview) {
    parts.push(
      '\n## Предыдущая проверка (attempt ' +
        params.previousReview.retry_context.attempt +
        ')',
    );
    parts.push(`Предыдущий score: ${params.previousReview.score}`);
    parts.push('Проблемы, которые должны были быть исправлены:');
    for (const issue of params.previousReview.issues) {
      parts.push(`- [${issue.severity}] ${issue.field}: ${issue.description}`);
    }
    parts.push(
      '\nПроверь, были ли эти проблемы действительно исправлены. Если нет — оценивай строже.',
    );
  }

  parts.push(`\nattempt: ${params.attemptNumber}`);
  parts.push(`max_attempts: 2`);
  if (params.previousReview) {
    parts.push(`prev_score: ${params.previousReview.score}`);
  }

  return parts.join('\n');
}

function trimForPrompt(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}\n...[truncated for critic context budget]`;
}

function extractHypotheses(description: string | null): { core: string | null; alternatives: string[] } {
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
    if (inAlternatives) {
      const alt = line.replace(/^(☐|\[?\d+\]?[\.\)]|-)\s*/u, '').trim();
      if (alt.length > 0) alternatives.push(alt);
    }
  }

  return { core, alternatives: Array.from(new Set(alternatives)).slice(0, 6) };
}

function interpolatePrompt(
  template: string,
  ideaTitle: string,
  domainLabel: string,
  geographyLabel: string,
): string {
  const replacements: Array<[string, string]> = [
    ['[X]', ideaTitle],
    ['[продукт]', ideaTitle],
    ['[продукт/тему]', ideaTitle],
    ['[Y]', domainLabel],
    ['[ниша]', domainLabel],
    ['[тип бизнеса]', domainLabel],
    ['[география]', geographyLabel],
    ['[рынок/география]', geographyLabel],
  ];

  let output = template;
  for (const [token, value] of replacements) {
    output = output.split(token).join(value);
  }
  return output;
}

function detectDomain(text: string): string {
  const source = text.toLowerCase();
  if (
    source.includes('aerospace') ||
    source.includes('new space') ||
    source.includes('ракет') ||
    source.includes('косм')
  ) {
    return 'aerospace';
  }
  if (source.includes('education') || source.includes('edtech') || source.includes('университет')) {
    return 'edtech';
  }
  if (source.includes('fintech') || source.includes('платеж') || source.includes('банк')) {
    return 'fintech';
  }
  if (source.includes('saas') || source.includes('software') || source.includes('b2b')) {
    return 'saas';
  }
  return 'general_b2b';
}

function detectGeography(text: string): string {
  const source = text.toLowerCase();
  if (source.includes('сша') || source.includes('usa')) return 'США';
  if (source.includes('eu') || source.includes('европ')) return 'Европа';
  if (source.includes('росс') || source.includes('рф')) return 'Россия';
  if (source.includes('снг') || source.includes('cis')) return 'СНГ';
  return 'Глобально';
}

function parseVerdict(
  raw: string,
  checklist: ChecklistItem[],
  attemptNumber: number,
): CriticVerdict {
  let cleaned = raw.trim();

  const jsonMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    cleaned = jsonMatch[1].trim();
  }

  const braceStart = cleaned.indexOf('{');
  const braceEnd = cleaned.lastIndexOf('}');
  if (braceStart !== -1 && braceEnd !== -1) {
    cleaned = cleaned.slice(braceStart, braceEnd + 1);
  }

  try {
    const parsed = JSON.parse(cleaned);
    const validated = criticVerdictSchema.parse(parsed);
    return validated;
  } catch {
    console.warn('[critic-agent] Failed to parse critic verdict, generating fallback');
    return buildFallbackVerdict(checklist, attemptNumber);
  }
}

function buildFallbackVerdict(
  checklist: ChecklistItem[],
  attemptNumber: number,
): CriticVerdict {
  const checklistResult: Record<string, boolean> = {};
  for (const item of checklist) {
    checklistResult[item.id] = false;
  }

  return {
    verdict: 'REVISE',
    score: 0.3,
    checklist: checklistResult,
    issues: [
      {
        field: 'parsing',
        severity: 'major',
        description: 'Критик не смог вернуть структурированный ответ — требуется повторная проверка',
        location: 'critic_output',
      },
    ],
    suggestions: ['Повторить проверку'],
    retry_context: {
      attempt: attemptNumber,
      max_attempts: 2,
      prev_score: null,
      focus_only: checklist.map((c) => c.id),
    },
  };
}

async function loadPreviousReview(
  stepId: string,
  retryCount: number,
): Promise<CriticVerdict | null> {
  if (retryCount === 0) return null;

  const [review] = await db
    .select()
    .from(validationReviews)
    .where(
      and(
        eq(validationReviews.stepId, stepId),
        eq(validationReviews.attemptNumber, retryCount),
      ),
    )
    .limit(1);

  if (!review) return null;

  return {
    verdict: review.verdict as 'ACCEPT' | 'REVISE' | 'REJECT',
    score: review.score,
    checklist: review.checklistResult as Record<string, boolean>,
    issues: review.issues as CriticVerdict['issues'],
    suggestions: review.suggestions as string[],
    retry_context: {
      attempt: review.attemptNumber,
      max_attempts: 2,
      prev_score: null,
      focus_only: review.focusOnly as string[],
    },
  };
}
