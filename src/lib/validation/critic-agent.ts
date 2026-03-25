import { db } from '@/db';
import { validationReviews, validationSteps } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { runClaudeAgent } from '@/lib/agents/claude-engine';
import { createToolAdapter } from '@/lib/agents/tool-adapter';
import { buildClaudeToolsArray } from '@/lib/agents/claude-tool-defs';
import { criticVerdictSchema, type CriticVerdict } from '@/lib/validators';
import { getStepDefinition, type ChecklistItem } from './step-definitions';
import {
  buildExternalSourcesGuidance,
  resolveStepClaudeToolIds,
} from './tool-mapping';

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

  const criticToolIds = resolveStepClaudeToolIds(stepDef, 'critic');
  const claudeTools = buildClaudeToolsArray(criticToolIds);
  const externalSourcesGuidance = buildExternalSourcesGuidance(stepDef);

  const systemPrompt = buildCriticSystemPrompt(stepDef.checklist, externalSourcesGuidance);
  const userMessage = buildCriticUserMessage({
    stepTitle: stepDef.title,
    criticPrompt: stepDef.criticPrompt,
    checklist: stepDef.checklist,
    externalSourcesGuidance,
    artifactContent,
    attemptNumber: step.retryCount + 1,
    previousReview,
  });

  const rawResult = await runClaudeAgent({
    systemPrompt,
    userMessage,
    claudeTools,
    internalFunctions: [],
    toolAdapter,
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
    'You are a strict quality reviewer for a hypothesis validation pipeline.',
    'You evaluate artifacts produced by an executor agent against a predefined checklist.',
    'You NEVER see the executor\'s prompt — you only judge the output quality.',
    '',
    'CHECKLIST CRITERIA:',
    checklistStr,
    '',
    externalSourcesGuidance
      ? 'EXTERNAL VERIFICATION MODE: For high-impact factual claims, run targeted web verification before scoring.'
      : 'EXTERNAL VERIFICATION MODE: Use only provided artifact content and internal consistency checks.',
    externalSourcesGuidance
      ? 'When verification is used, reflect conflicts and missing confirmations in issues/suggestions.'
      : '',
    '',
    'SCORING:',
    `- Score 0.0 to 1.0. ACCEPT threshold: >= ${ACCEPT_THRESHOLD}`,
    '- Each checklist item contributes equally to the score',
    '',
    'SEVERITY LEVELS for issues:',
    '- minor: formatting, style, small omissions — agent can fix alone',
    '- major: missing data or sources — agent needs to search more',
    '- critical: contradictory data, market not found — requires human escalation',
    '',
    'You MUST respond with ONLY a valid JSON object matching this exact schema:',
    '{',
    '  "verdict": "ACCEPT" | "REVISE" | "REJECT",',
    '  "score": number (0-1),',
    '  "checklist": { "criterion_id": true/false, ... },',
    '  "issues": [{ "field": string, "severity": "minor"|"major"|"critical", "description": string, "location": string }],',
    '  "suggestions": [string],',
    '  "retry_context": { "attempt": number, "max_attempts": 2, "prev_score": number|null, "focus_only": [string] }',
    '}',
    '',
    'Rules:',
    '- If score >= 0.8 and no critical issues → verdict ACCEPT',
    '- If score < 0.8 and fixable issues → verdict REVISE',
    '- If critical contradictions or completely inadequate → verdict REJECT',
    '- focus_only should list checklist IDs that failed and need fixing',
    '- Write descriptions in Russian',
    '- Return ONLY the JSON, no markdown fences, no extra text',
  ].join('\n');
}

interface CriticUserMessageParams {
  stepTitle: string;
  criticPrompt: string;
  checklist: ChecklistItem[];
  externalSourcesGuidance: string;
  artifactContent: string;
  attemptNumber: number;
  previousReview?: CriticVerdict | null;
}

function buildCriticUserMessage(params: CriticUserMessageParams): string {
  const parts: string[] = [
    `# Проверка шага: ${params.stepTitle}`,
    `\n## Инструкция проверки\n${params.criticPrompt}`,
    params.externalSourcesGuidance
      ? `\n## Источники для внешней верификации\n${params.externalSourcesGuidance}`
      : '',
    `\n## Артефакт для проверки\n${params.artifactContent}`,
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
