import type {
  StepDefinition,
  ValidationExternalToolHint,
  ValidationToolRole,
} from './step-definitions';
import type { LlmProvider } from '@/lib/agents/llm-router';
import type {
  ValidationLogicalToolId,
  ValidationToolPolicy,
} from './step-llm-policy';

const FALLBACK_PROVIDER_TOOLS: Record<LlmProvider, string[]> = {
  anthropic: ['claude:web_search'],
  google: ['gemini:google_search'],
  replicate: [],
  groq: ['claude:web_search'],
  deepseek: ['claude:web_search'],
};

const EXTERNAL_HINT_TO_CLAUDE_TOOL_IDS: Record<ValidationExternalToolHint, string[]> = {
  deep_research: ['claude:web_search', 'claude:web_fetch'],
  web_search_api: ['claude:web_search'],
  web_fetch: ['claude:web_fetch'],
  linkedin_sales_nav: ['claude:web_search', 'claude:web_fetch'],
  statista: ['claude:web_search', 'claude:web_fetch'],
  similarweb: ['claude:web_search', 'claude:web_fetch'],
  google_trends: ['claude:web_search', 'claude:web_fetch'],
  crunchbase: ['claude:web_search', 'claude:web_fetch'],
  public_reports: ['claude:web_search', 'claude:web_fetch'],
  firecrawl: ['claude:web_search', 'claude:web_fetch'],
  app_store_reviews: ['claude:web_search', 'claude:web_fetch'],
  g2_trustpilot: ['claude:web_search', 'claude:web_fetch'],
  producthunt: ['claude:web_search', 'claude:web_fetch'],
  pitchbook: ['claude:web_search', 'claude:web_fetch'],
  unit_economics_calculator: ['claude:web_search'],
  keyword_research: ['claude:web_search'],
  reddit: ['claude:web_search', 'claude:web_fetch'],
  twitter: ['claude:web_search', 'claude:web_fetch'],
  youtube_data: ['claude:web_search', 'claude:web_fetch'],
  google_patents: ['claude:web_search', 'claude:web_fetch'],
  legal_databases: ['claude:web_search', 'claude:web_fetch'],
  license_registries: ['claude:web_search', 'claude:web_fetch'],
};

const EXTERNAL_HINT_TO_GOOGLE_TOOL_IDS: Record<ValidationExternalToolHint, string[]> = {
  deep_research: ['gemini:google_search'],
  web_search_api: ['gemini:google_search'],
  web_fetch: ['gemini:google_search'],
  linkedin_sales_nav: ['gemini:google_search'],
  statista: ['gemini:google_search'],
  similarweb: ['gemini:google_search'],
  google_trends: ['gemini:google_search'],
  crunchbase: ['gemini:google_search'],
  public_reports: ['gemini:google_search'],
  firecrawl: ['gemini:google_search'],
  app_store_reviews: ['gemini:google_search'],
  g2_trustpilot: ['gemini:google_search'],
  producthunt: ['gemini:google_search'],
  pitchbook: ['gemini:google_search'],
  unit_economics_calculator: ['gemini:google_search'],
  keyword_research: ['gemini:google_search'],
  reddit: ['gemini:google_search'],
  twitter: ['gemini:google_search'],
  youtube_data: ['gemini:google_search'],
  google_patents: ['gemini:google_search'],
  legal_databases: ['gemini:google_search'],
  license_registries: ['gemini:google_search'],
};

const EXTERNAL_HINT_LABELS_RU: Record<ValidationExternalToolHint, string> = {
  deep_research: 'Deep Research',
  web_search_api: 'Web Search API',
  web_fetch: 'Web Fetch',
  linkedin_sales_nav: 'LinkedIn Sales Navigator',
  statista: 'Statista',
  similarweb: 'SimilarWeb',
  google_trends: 'Google Trends',
  crunchbase: 'Crunchbase',
  public_reports: 'Публичные отчеты',
  firecrawl: 'Firecrawl',
  app_store_reviews: 'App Store / Play Store отзывы',
  g2_trustpilot: 'G2 / Trustpilot',
  producthunt: 'Product Hunt',
  pitchbook: 'PitchBook',
  unit_economics_calculator: 'Калькуляторы юнит-экономики',
  keyword_research: 'Keyword Research',
  reddit: 'Reddit',
  twitter: 'Twitter/X',
  youtube_data: 'YouTube Data',
  google_patents: 'Google Patents',
  legal_databases: 'Правовые базы',
  license_registries: 'Реестры лицензий',
};

const EXTERNAL_HINT_ACTION_GUIDE_RU: Record<ValidationExternalToolHint, string> = {
  deep_research:
    'Сначала собери обзор рынка и ключевые цифры, затем проверь каждую ключевую метрику по второму независимому источнику.',
  web_search_api:
    'Используй для быстрого поиска первоисточников, всегда сохраняй URL и дату публикации.',
  web_fetch:
    'Открывай найденные страницы и извлекай точные значения, а не пересказ из сниппета поиска.',
  linkedin_sales_nav:
    'Используй для оценки ICP: тип компаний, роли ЛПР, размер команды и потенциальный объем аккаунтов.',
  statista:
    'Ищи объемы рынков, CAGR и отраслевые срезы. Указывай год и единицы измерения.',
  similarweb:
    'Проверяй трафик конкурентов: визиты, тренд, источники трафика, геораспределение.',
  google_trends:
    'Снимай динамику интереса минимум за 24 месяца и отмечай сезонность и резкие аномалии.',
  crunchbase:
    'Используй для проверки активности конкурентов: раунды, рост, фокус сегментов.',
  public_reports:
    'Ищи публичные отчеты регуляторов, отраслевых ассоциаций и research-компаний для базовых оценок рынка.',
  firecrawl:
    'Собирай структурированные данные с сайтов конкурентов (pricing/features/use-cases) для сравнения.',
  app_store_reviews:
    'Извлекай повторяющиеся жалобы и запросы функций из отзывов пользователей.',
  g2_trustpilot:
    'Используй для валидации боли клиента и причин выбора/отказа от конкурентов.',
  producthunt:
    'Проверяй спрос на похожие решения по комментариям и динамике обсуждений.',
  pitchbook:
    'Подтверждай инвестиционные сигналы и структуру рыночных сегментов.',
  unit_economics_calculator:
    'Проверяй расчет CAC/LTV/churn и проводи быстрый sanity-check чувствительности.',
  keyword_research:
    'Собери коммерческие и информационные запросы и раздели их по интенту.',
  reddit:
    'Ищи свежие обсуждения боли, фиксируй конкретные формулировки проблем пользователей.',
  twitter:
    'Отслеживай свежие сигналы интереса, кейсы использования и жалобы пользователей.',
  youtube_data:
    'Используй как дополнительный сигнал интереса: темы видео, комментарии, динамика контента.',
  google_patents:
    'Проверяй патентные семьи и совпадения по ключевым технологическим компонентам.',
  legal_databases:
    'Подтверждай регуляторные требования по официальным правовым источникам.',
  license_registries:
    'Проверяй наличие обязательных лицензий/сертификаций и требования к их получению.',
};

const LOGICAL_TOOL_TO_PROVIDER_TOOL_IDS: Record<
  ValidationLogicalToolId,
  Record<LlmProvider, string[]>
> = {
  'logical:market_data': {
    anthropic: ['claude:web_search'],
    google: ['gemini:google_search'],
    replicate: ['logical:market_data'],
    groq: ['claude:web_search'],
    deepseek: ['claude:web_search'],
  },
  'logical:traffic_intel': {
    anthropic: ['claude:web_search'],
    google: ['gemini:google_search'],
    replicate: ['logical:traffic_intel'],
    groq: ['claude:web_search'],
    deepseek: ['claude:web_search'],
  },
  'logical:review_mining': {
    anthropic: ['claude:web_search'],
    google: ['gemini:google_search'],
    replicate: ['logical:review_mining'],
    groq: ['claude:web_search'],
    deepseek: ['claude:web_search'],
  },
};

function unique<T extends string>(items: T[]): T[] {
  return Array.from(new Set(items));
}

function resolveRoleDefaultToolIds(
  stepDef: StepDefinition,
  role: ValidationToolRole,
  provider: LlmProvider,
): string[] {
  if (role === 'executor') return stepDef.executorTools;
  if (provider === 'replicate') return [];
  return stepDef.criticTools.filter((toolId) =>
    provider === 'google' || provider === 'groq'
      ? toolId === 'gemini:google_search' || toolId === 'claude:web_search'
      : toolId === 'claude:web_search',
  );
}

function mapLogicalToolIds(
  toolIds: string[],
  provider: LlmProvider,
): string[] {
  return toolIds.flatMap((toolId) => {
    if (toolId in LOGICAL_TOOL_TO_PROVIDER_TOOL_IDS) {
      return LOGICAL_TOOL_TO_PROVIDER_TOOL_IDS[toolId as ValidationLogicalToolId][provider];
    }
    return [toolId];
  });
}

function filterProviderToolIds(
  toolIds: string[],
  provider: LlmProvider,
): string[] {
  return toolIds.filter((toolId) => {
    if (provider === 'replicate') {
      return !toolId.startsWith('gemini:') && !toolId.startsWith('claude:');
    }
    if (provider === 'groq') {
      return (
        toolId === 'gemini:google_search' ||
        toolId === 'claude:web_search' ||
        toolId === 'claude:web_fetch'
      );
    }
    if (provider === 'deepseek') {
      return false;
    }
    if (provider === 'google') {
      return (
        toolId.startsWith('gemini:') ||
        toolId === 'claude:web_search' ||
        toolId === 'claude:web_fetch'
      );
    }
    return toolId.startsWith('claude:');
  });
}

export function resolveStepToolIds(
  stepDef: StepDefinition,
  role: ValidationToolRole,
  provider: LlmProvider,
  toolPolicy: ValidationToolPolicy = { mode: 'inherit_step_defaults' },
): string[] {
  const roleTools =
    toolPolicy.mode === 'override_allowlist'
      ? toolPolicy.toolIds
      : resolveRoleDefaultToolIds(stepDef, role, provider);
  const hintMap =
    provider === 'google'
      ? EXTERNAL_HINT_TO_GOOGLE_TOOL_IDS
      : EXTERNAL_HINT_TO_CLAUDE_TOOL_IDS;
  const mappedByHints =
    role === 'executor' && toolPolicy.mode === 'inherit_step_defaults'
      ? stepDef.externalToolHints.flatMap((hint) => hintMap[hint] ?? [])
      : [];

  const merged = unique([
    ...mapLogicalToolIds(roleTools, provider),
    ...mapLogicalToolIds(mappedByHints, provider),
  ]);
  const providerToolIds = filterProviderToolIds(merged, provider);

  if (providerToolIds.length > 0) return providerToolIds;
  return [...FALLBACK_PROVIDER_TOOLS[provider]];
}

export function resolveStepClaudeToolIds(
  stepDef: StepDefinition,
  role: ValidationToolRole,
): string[] {
  return resolveStepToolIds(stepDef, role, 'anthropic');
}

export function buildExternalSourcesGuidance(stepDef: StepDefinition): string {
  if (stepDef.externalToolHints.length === 0) return '';

  const lines: string[] = [
    'Используй источники ниже как обязательные каналы верификации и укажи ссылку на каждый использованный источник:',
  ];

  for (const hint of unique(stepDef.externalToolHints)) {
    lines.push(`- ${EXTERNAL_HINT_LABELS_RU[hint]}: ${EXTERNAL_HINT_ACTION_GUIDE_RU[hint]}`);
  }

  lines.push(
    '- Для каждой ключевой метрики фиксируй: значение, период, единицу измерения, URL, дату публикации.',
  );
  return lines.join('\n');
}

