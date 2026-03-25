export type StepTag =
  | 'segment_persona'
  | 'tam_sam_som'
  | 'competitors'
  | 'unit_economics'
  | 'demand_signals'
  | 'barriers_risks';

export type StepType = 'human_agent' | 'pure_agent';

export type ValidationToolRole = 'executor' | 'critic';

export type ValidationExternalToolHint =
  | 'deep_research'
  | 'web_search_api'
  | 'web_fetch'
  | 'linkedin_sales_nav'
  | 'statista'
  | 'similarweb'
  | 'google_trends'
  | 'crunchbase'
  | 'public_reports'
  | 'firecrawl'
  | 'app_store_reviews'
  | 'g2_trustpilot'
  | 'producthunt'
  | 'pitchbook'
  | 'unit_economics_calculator'
  | 'keyword_research'
  | 'reddit'
  | 'twitter'
  | 'youtube_data'
  | 'google_patents'
  | 'legal_databases'
  | 'license_registries';

export interface ChecklistItem {
  id: string;
  description: string;
}

export interface StepDefinition {
  stepNumber: number;
  tag: StepTag;
  title: string;
  stepType: StepType;
  dependsOn: number[];
  executorPrompt: string;
  criticPrompt: string;
  checklist: ChecklistItem[];
  executorTools: string[];
  criticTools: string[];
  externalToolHints: ValidationExternalToolHint[];
  outputArtifactType: 'research' | 'document' | 'analysis' | 'brief' | 'other';
}

export const STEP_DEFINITIONS: StepDefinition[] = [
  {
    stepNumber: 2,
    tag: 'segment_persona',
    title: 'Целевой сегмент и персона',
    stepType: 'human_agent',
    dependsOn: [],
    executorPrompt: [
      'Найди ЦА для продукта [X] в нише [Y].',
      'Определи размер сегмента, демографию, боли, каналы, платёжеспособность.',
      'Приведи цифры и источники.',
    ].join(' '),
    criticPrompt: [
      'Проверь карточку персоны: есть ли конкретные цифры размера сегмента?',
      'Подтверждены ли боли реальными данными (не домыслы)? Есть ли источники?',
      'Оцени полноту по чеклисту. Если <3 боли подтверждены — REJECT.',
    ].join(' '),
    checklist: [
      { id: 'segments_count', description: 'Минимум 2 сегмента описаны' },
      { id: 'segment_sizes', description: 'Размер каждого сегмента в $ или людях' },
      { id: 'pains_sourced', description: 'Указаны ≥3 боли с источниками' },
      { id: 'channels_listed', description: 'Каналы привлечения перечислены' },
      { id: 'no_unsubstantiated', description: 'Нет голословных утверждений — каждый факт со ссылкой' },
    ],
    executorTools: ['claude:web_search', 'claude:web_fetch'],
    criticTools: ['claude:web_search'],
    externalToolHints: [
      'deep_research',
      'web_search_api',
      'linkedin_sales_nav',
      'statista',
      'similarweb',
      'public_reports',
    ],
    outputArtifactType: 'research',
  },
  {
    stepNumber: 3,
    tag: 'tam_sam_som',
    title: 'Объём рынка (TAM/SAM/SOM)',
    stepType: 'human_agent',
    dependsOn: [2],
    executorPrompt: [
      'Оцени рынок для [продукт] в [география].',
      'TAM, SAM, SOM с источниками. Top-down и bottom-up.',
      'CAGR и динамика 3-5 лет.',
    ].join(' '),
    criticPrompt: [
      'Сравни TAM из top-down и bottom-up. Расхождение >5x — красный флаг, потребуй пересчёт.',
      'Проверь: SOM не >10% от SAM для стартапа.',
      'Проверь свежесть источников (>2 лет = REVISE).',
    ].join(' '),
    checklist: [
      { id: 'tam_sam_som_present', description: 'TAM, SAM, SOM — все три указаны' },
      { id: 'both_approaches', description: 'Оба подхода (top-down + bottom-up)' },
      { id: 'spread_within_3x', description: 'Разброс оценок ≤3x между подходами' },
      { id: 'cagr_sourced', description: 'CAGR указан с источником' },
      { id: 'sources_fresh', description: 'Даты отчётов не старше 2 лет' },
      { id: 'som_realistic', description: 'SOM обоснован реалистично' },
    ],
    executorTools: ['claude:web_search', 'claude:web_fetch'],
    criticTools: ['claude:web_search', 'claude:web_fetch'],
    externalToolHints: [
      'deep_research',
      'statista',
      'google_trends',
      'crunchbase',
      'public_reports',
    ],
    outputArtifactType: 'analysis',
  },
  {
    stepNumber: 4,
    tag: 'competitors',
    title: 'Конкурентный анализ',
    stepType: 'pure_agent',
    dependsOn: [],
    executorPrompt: [
      'Карта конкурентов для [продукт] в [ниша].',
      'Для каждого: цены, фичи, трафик, отзывы, слабые стороны.',
      'Пустые ниши и дифференциация.',
    ].join(' '),
    criticPrompt: [
      'Проверь: все ли ячейки матрицы заполнены?',
      'Есть ли конкуренты, которых исполнитель пропустил (поищи дополнительно)?',
      'Совпадают ли данные трафика с реальностью?',
      'Пустые ниши — реальные или натянутые?',
    ].join(' '),
    checklist: [
      { id: 'direct_competitors_5', description: '≥5 прямых конкурентов найдено' },
      { id: 'indirect_competitors_2', description: '≥2 косвенных / заменителя' },
      { id: 'pricing_features_traffic', description: 'У каждого: цена + фичи + трафик' },
      { id: 'traffic_data', description: 'Данные о трафике из SimilarWeb или аналога' },
      { id: 'empty_niches_2', description: 'Найдены ≥2 пустые ниши' },
      { id: 'matrix_complete', description: 'Матрица заполнена без пропусков' },
    ],
    executorTools: ['claude:web_search', 'claude:web_fetch'],
    criticTools: ['claude:web_search', 'claude:web_fetch'],
    externalToolHints: [
      'deep_research',
      'similarweb',
      'firecrawl',
      'app_store_reviews',
      'g2_trustpilot',
      'producthunt',
      'web_search_api',
    ],
    outputArtifactType: 'analysis',
  },
  {
    stepNumber: 5,
    tag: 'unit_economics',
    title: 'Бизнес-модель и юнит-экономика',
    stepType: 'human_agent',
    dependsOn: [3, 4],
    executorPrompt: [
      'Бенчмарки юнит-экономики для [тип бизнеса] в [ниша]:',
      'CAC, LTV, churn, маржинальность, средний чек.',
      'Публичные данные и стандарты.',
    ].join(' '),
    criticPrompt: [
      'Проверь: LTV/CAC >3? Churn реалистичен для ниши?',
      'P&L сходится математически? Бенчмарки не устарели?',
      'Если LTV/CAC <2 — REJECT с рекомендацией пересмотреть модель.',
    ].join(' '),
    checklist: [
      { id: 'cac_ltv_present', description: 'CAC, LTV, LTV/CAC — всё заполнено' },
      { id: 'benchmarks_sourced', description: 'Бенчмарки из ≥3 источников' },
      { id: 'ltv_cac_ratio', description: 'LTV/CAC >3 (иначе — красный флаг)' },
      { id: 'pnl_12m', description: 'P&L построен на 12 месяцев' },
      { id: 'assumptions_sourced', description: 'Указаны допущения и их источники' },
      { id: 'check_realistic', description: 'Чек реалистичен для сегмента' },
    ],
    executorTools: ['claude:web_search', 'claude:web_fetch'],
    criticTools: ['claude:web_search', 'claude:web_fetch'],
    externalToolHints: [
      'deep_research',
      'crunchbase',
      'pitchbook',
      'public_reports',
      'unit_economics_calculator',
    ],
    outputArtifactType: 'analysis',
  },
  {
    stepNumber: 6,
    tag: 'demand_signals',
    title: 'Проверка спроса (demand signals)',
    stepType: 'pure_agent',
    dependsOn: [],
    executorPrompt: [
      'Спрос на [продукт/тему] в [география].',
      'Google Trends 2 года, частотность ключей, Reddit, waitlist аналогов, рост в соцсетях.',
    ].join(' '),
    criticPrompt: [
      'Тренд падает? Это стоп-сигнал — отметь.',
      'Ключевые запросы информационные или коммерческие?',
      'Если >80% информационных — спрос слабый.',
      'Ветки Reddit свежие или мёртвые?',
    ].join(' '),
    checklist: [
      { id: 'trends_up_or_stable', description: 'Google Trends — тренд вверх или стабильный' },
      { id: 'keywords_10', description: '≥10 ключевых запросов с частотностью' },
      { id: 'discussions_3', description: '≥3 ветки обсуждений (Reddit/форумы)' },
      { id: 'seasonality_noted', description: 'Сезонность учтена' },
      { id: 'competitor_queries_compared', description: 'Сравнение с конкурентными запросами' },
      { id: 'data_fresh', description: 'Данные не старше 6 мес' },
    ],
    executorTools: ['claude:web_search', 'claude:web_fetch'],
    criticTools: ['claude:web_search'],
    externalToolHints: [
      'google_trends',
      'keyword_research',
      'reddit',
      'twitter',
      'firecrawl',
      'youtube_data',
      'web_search_api',
    ],
    outputArtifactType: 'research',
  },
  {
    stepNumber: 7,
    tag: 'barriers_risks',
    title: 'Барьеры входа и риски',
    stepType: 'human_agent',
    dependsOn: [5, 6],
    executorPrompt: [
      'Барьеры для [продукт] в [рынок/география]:',
      'регуляторные, патенты, лицензии, технологические.',
      'Уровень риска + пути митигации.',
    ].join(' '),
    criticPrompt: [
      'Есть ли killer-риски, которые исполнитель недооценил?',
      'Патентный поиск реально проведён или формальный?',
      'Митигация реалистична или wishful thinking?',
      'Если найден killer-риск без митигации — REJECT.',
    ].join(' '),
    checklist: [
      { id: 'all_barrier_types', description: 'Все 4 типа барьеров проверены' },
      { id: 'risk_levels', description: 'Каждый риск: уровень + обоснование' },
      { id: 'patent_search', description: 'Патентный поиск выполнен' },
      { id: 'mitigation_per_risk', description: 'Митигация предложена для каждого' },
      { id: 'killer_risks_flagged', description: 'Killer-риски (если есть) явно выделены' },
      { id: 'legal_sourced', description: 'Правовые требования со ссылками' },
    ],
    executorTools: ['claude:web_search', 'claude:web_fetch'],
    criticTools: ['claude:web_search', 'claude:web_fetch'],
    externalToolHints: [
      'deep_research',
      'google_patents',
      'legal_databases',
      'web_search_api',
      'license_registries',
    ],
    outputArtifactType: 'analysis',
  },
];

export function getStepDefinition(stepNumber: number): StepDefinition | undefined {
  return STEP_DEFINITIONS.find((s) => s.stepNumber === stepNumber);
}

export function getStepDefinitionByTag(tag: StepTag): StepDefinition | undefined {
  return STEP_DEFINITIONS.find((s) => s.tag === tag);
}

export function getStartingSteps(): StepDefinition[] {
  return STEP_DEFINITIONS.filter((s) => s.dependsOn.length === 0);
}
