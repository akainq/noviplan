import { buildClaudeToolsArray } from '@/lib/agents/claude-tool-defs';
import { runClaudeAgent } from '@/lib/agents/claude-engine';
import { runGeminiAgent } from '@/lib/agents/gemini-engine';
import { hasProviderApiKey, type LlmProvider } from '@/lib/agents/llm-router';
import type { ToolAdapter } from '@/lib/agents/registry';
import type { StepTag, ValidationToolRole } from './step-definitions';

const PRE_RESEARCH_MAX_TOKENS = 1400;
const PRE_RESEARCH_GEMINI_MODEL = 'gemini-3.1-flash-lite-preview';

interface BuildPreResearchContextOptions {
  provider: LlmProvider;
  role: ValidationToolRole;
  stepTag: StepTag;
  stepTitle: string;
  ideaTitle: string;
  ideaDescription: string | null;
  ideaGoal: string | null;
  externalSourcesGuidance: string;
  requestedToolIds: string[];
  taskPrompt: string;
  artifactContent?: string;
  toolAdapter: ToolAdapter;
}

function shouldRunPreResearch(opts: BuildPreResearchContextOptions): boolean {
  if (opts.provider !== 'replicate' && opts.provider !== 'groq' && opts.provider !== 'deepseek') return false;
  if (opts.requestedToolIds.length > 0) return true;
  return opts.externalSourcesGuidance.trim().length > 0;
}

function getProviderLabel(provider: LlmProvider): string {
  if (provider === 'groq') return 'Groq';
  if (provider === 'replicate') return 'Replicate';
  if (provider === 'deepseek') return 'DeepSeek';
  return provider;
}

function buildPreResearchUserMessage(opts: BuildPreResearchContextOptions): string {
  const parts: string[] = [
    `Шаг валидации: ${opts.stepTitle} (${opts.stepTag}), роль: ${opts.role}`,
    `Идея: ${opts.ideaTitle}`,
  ];

  if (opts.ideaDescription) parts.push(`Описание: ${opts.ideaDescription}`);
  if (opts.ideaGoal) parts.push(`Goal: ${opts.ideaGoal}`);
  if (opts.externalSourcesGuidance) {
    parts.push(`Обязательные источники:\n${opts.externalSourcesGuidance}`);
  }
  parts.push(`Задача роли:\n${opts.taskPrompt}`);

  if (opts.artifactContent && opts.role === 'critic') {
    parts.push(`Артефакт для проверки (фрагмент):\n${opts.artifactContent.slice(0, 3500)}`);
  }

  parts.push(
    'Собери короткий research-brief: ключевые факты, цифры, риски, и 5-8 ссылок на источники (URL + что подтверждают).',
  );

  return parts.join('\n\n');
}

async function runGooglePreResearch(
  userMessage: string,
  toolAdapter: ToolAdapter,
): Promise<string> {
  return runGeminiAgent({
    systemPrompt:
      'Ты исследователь validation pipeline. Собирай проверяемые факты из web search и возвращай структурированный markdown с короткими выводами и ссылками.',
    userMessage,
    useGoogleSearch: true,
    internalFunctions: [],
    toolAdapter,
    model: PRE_RESEARCH_GEMINI_MODEL,
    maxTokens: PRE_RESEARCH_MAX_TOKENS,
  });
}

async function runAnthropicPreResearch(
  userMessage: string,
  toolAdapter: ToolAdapter,
): Promise<string> {
  return runClaudeAgent({
    systemPrompt:
      'Ты исследователь validation pipeline. Используй web_search/web_fetch, верни concise markdown с подтвержденными фактами и ссылками.',
    userMessage,
    claudeTools: buildClaudeToolsArray(['claude:web_search', 'claude:web_fetch']),
    internalFunctions: [],
    toolAdapter,
    maxTokens: PRE_RESEARCH_MAX_TOKENS,
  });
}

export async function buildPreResearchContext(
  opts: BuildPreResearchContextOptions,
): Promise<string | null> {
  if (!shouldRunPreResearch(opts)) return null;

  const userMessage = buildPreResearchUserMessage(opts);

  try {
    if (hasProviderApiKey('google')) {
      const report = await runGooglePreResearch(userMessage, opts.toolAdapter);
      return [
        '## Предварительное исследование (pre-research)',
        `_Собрано через Gemini search grounding для последующего запуска модели ${getProviderLabel(opts.provider)}._`,
        report,
      ].join('\n\n');
    }

    if (hasProviderApiKey('anthropic')) {
      const report = await runAnthropicPreResearch(userMessage, opts.toolAdapter);
      return [
        '## Предварительное исследование (pre-research)',
        `_Собрано через Claude web tools для последующего запуска модели ${getProviderLabel(opts.provider)}._`,
        report,
      ].join('\n\n');
    }
  } catch (error) {
    return [
      '## Предварительное исследование (pre-research)',
      `Не удалось собрать внешние данные: ${error instanceof Error ? error.message : String(error)}`,
    ].join('\n\n');
  }

  return [
    '## Предварительное исследование (pre-research)',
    'Пропущено: для сбора внешних источников нужен `GEMINI_API_KEY` или `ANTHROPIC_API_KEY`.',
  ].join('\n\n');
}
