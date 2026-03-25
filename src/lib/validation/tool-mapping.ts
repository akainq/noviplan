import type {
  StepDefinition,
  ValidationExternalToolHint,
  ValidationToolRole,
} from './step-definitions';

const FALLBACK_CLAUDE_TOOL_IDS = ['claude:web_search'];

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

function unique(items: string[]): string[] {
  return Array.from(new Set(items));
}

export function resolveStepClaudeToolIds(
  stepDef: StepDefinition,
  role: ValidationToolRole,
): string[] {
  const roleTools = role === 'executor' ? stepDef.executorTools : stepDef.criticTools;
  const mappedByHints =
    role === 'executor'
      ? stepDef.externalToolHints.flatMap((hint) => EXTERNAL_HINT_TO_CLAUDE_TOOL_IDS[hint] ?? [])
      : [];

  const merged = unique([...roleTools, ...mappedByHints]).filter((toolId) =>
    toolId.startsWith('claude:'),
  );

  if (merged.length > 0) return merged;
  return [...FALLBACK_CLAUDE_TOOL_IDS];
}

export function buildExternalSourcesGuidance(stepDef: StepDefinition): string {
  if (stepDef.externalToolHints.length === 0) return '';

  const labels = unique(stepDef.externalToolHints.map((hint) => EXTERNAL_HINT_LABELS_RU[hint]));
  return labels.map((label) => `- ${label}`).join('\n');
}

