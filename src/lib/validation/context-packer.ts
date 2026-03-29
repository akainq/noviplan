import { db } from '@/db';
import { validationSteps, ideaArtifacts, validationRuns, ideas } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { runLlmAgent } from '@/lib/agents/llm-router';
import { resolveWorkspaceLlmProvider } from '@/lib/agents/provider-selection';
import { createToolAdapter } from '@/lib/agents/tool-adapter';
import { getStepDefinition } from './step-definitions';

const PACKER_SYSTEM_PROMPT = [
  'Ты executive-аналитик и формируешь одностраничное summary для решения go/no-go.',
  'Ты получаешь артефакты из шагов валидации и должен связать выводы с гипотезами идеи.',
  'Твоя задача:',
  '1. Выделить 2-3 ключевые метрики/факта из КАЖДОГО шага',
  '2. Явно отметить green lights и red flags',
  '3. Для основной и альтернативных гипотез указать статус: подтверждена/частично/не подтверждена',
  '4. Дать рекомендацию по следующему действию (go/no-go/нужен дополнительный discovery)',
  '5. Сохранить компактность: чтение за 3 минуты',
  '',
  'Формат: markdown.',
  'Обязательные разделы: TL;DR, Статус гипотез, Доказательства по шагам, Ключевые риски, Рекомендация.',
  'Пиши на русском.',
  'Не используй createIdeaArtifact, просто верни текст.',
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
        return `## Шаг ${step.stepNumber}: ${title}${status}\n\n${trimForPrompt(artifact.content, 2500)}`;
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
    idea.description ? `\n## Извлеченные гипотезы\n${formatHypothesesFromDescription(idea.description)}` : '',
    `\n# Артефакты валидации\n\n${artifactSections}`,
    skippedNote,
    '\n---\nСобери executive summary и обязательно отрази статус основной и альтернативных гипотез.',
  ]
    .filter(Boolean)
    .join('\n');

  const toolAdapter = createToolAdapter({
    ideaId: run.ideaId,
    taskId: runId,
    userId,
    workspaceId: idea.workspaceId,
  });

  const provider = await resolveWorkspaceLlmProvider(idea.workspaceId);
  const summaryContent = await runLlmAgent({
    provider,
    systemPrompt: PACKER_SYSTEM_PROMPT,
    userMessage,
    claudeTools: [],
    useGoogleSearch: false,
    internalFunctions: [],
    toolAdapter,
    maxTokens: 3072,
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

function formatHypothesesFromDescription(description: string): string {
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
      const normalized = line.replace(/^[^:]*:\s*/u, '').trim();
      core = normalized.length > 0 && normalized !== line ? normalized : core;
      inAlternatives = false;
      continue;
    }
    if (lower.includes('альтернативные гипотез')) {
      inAlternatives = true;
      continue;
    }
    if (inAlternatives) {
      const cleaned = line.replace(/^(☐|\[?\d+\]?[\.\)]|-)\s*/u, '').trim();
      if (cleaned.length > 0) alternatives.push(cleaned);
    }
  }

  const parts: string[] = [];
  if (core) parts.push(`- Основная: ${core}`);
  if (alternatives.length > 0) {
    for (const item of Array.from(new Set(alternatives)).slice(0, 6)) {
      parts.push(`- Альтернативная: ${item}`);
    }
  }
  if (parts.length === 0) {
    return '- Гипотезы не распознаны, используй формулировки из описания идеи.';
  }
  return parts.join('\n');
}

function trimForPrompt(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}\n...[обрезано для компактного summary-контекста]`;
}
