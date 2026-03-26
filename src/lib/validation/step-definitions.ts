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
  retryHintByCriterion: Record<string, string>;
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
      'Подготовь исследование ЦА для продукта [X] в домене [Y], с учетом географии [география].',
      'Сфокусируйся на сегментах, которые способны купить продукт в горизонте 6-18 месяцев.',
      'Используй минимум 8 внешних источников и явно отделяй факт от гипотезы.',
      'Формат результата: (1) Краткий вывод, (2) Таблица сегментов, (3) Персона ключевого сегмента, (4) Риски и неопределенности, (5) Список источников.',
      'В каждом разделе приводи конкретные числа и ссылки на первоисточники.',
    ].join(' '),
    criticPrompt: [
      'Проверь релевантность: анализ действительно о продукте [X] и сегменте [Y], а не о смежном рынке.',
      'Проверь полноту и точность по чеклисту, с приоритетом на подтвержденные боли и размеры сегментов.',
      'Если сегменты описаны общими словами без подтвержденных метрик и ссылок, выставляй REVISE или REJECT.',
      'Калибровка: ACCEPT только при достаточной конкретике для запуска customer discovery интервью.',
    ].join(' '),
    checklist: [
      { id: 'segments_count', description: 'Минимум 2 сегмента описаны' },
      { id: 'segment_sizes', description: 'Размер каждого сегмента в $ или людях' },
      { id: 'pains_sourced', description: 'Указаны ≥3 боли с источниками' },
      { id: 'channels_listed', description: 'Каналы привлечения перечислены' },
      { id: 'no_unsubstantiated', description: 'Нет голословных утверждений — каждый факт со ссылкой' },
    ],
    retryHintByCriterion: {
      segments_count:
        'Добавь второй сегмент с отдельным ICP и причиной, почему он покупает раньше остальных.',
      segment_sizes:
        'Найди количественную оценку размера сегмента (люди/компании и денежный объем) по независимым источникам.',
      pains_sourced:
        'Для каждой боли добавь свидетельство: интервью, форум, отчет, обзор, заявка на закупку.',
      channels_listed:
        'Укажи конкретные каналы выхода: партнерства, сообщества, конференции, директ-аутрич, платная дистрибуция.',
      no_unsubstantiated:
        'Удали или пометь как гипотезу все утверждения без ссылки.',
    },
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
      'Оцени рынок для [продукт] в географии [география] с расчетами TAM/SAM/SOM.',
      'Обязательно сделай две независимые методики: top-down и bottom-up, затем сравни расхождение.',
      'Явно покажи допущения, формулы, единицы измерения и чувствительность по 2-3 ключевым переменным.',
      'Формат результата: (1) TL;DR, (2) Таблица TAM/SAM/SOM, (3) Методология top-down, (4) Методология bottom-up, (5) Проверка реалистичности SOM, (6) Источники.',
    ].join(' '),
    criticPrompt: [
      'Проверь релевантность: расчет относится к [продукт] и целевой географии [география].',
      'Сверь, что top-down и bottom-up выполнены корректно, а расхождение объяснено и не скрыто.',
      'Проверь свежесть источников и реалистичность SOM для раннего стартапа.',
      'Калибровка: ACCEPT только если формулы воспроизводимы и допущения прозрачно описаны.',
    ].join(' '),
    checklist: [
      { id: 'tam_sam_som_present', description: 'TAM, SAM, SOM — все три указаны' },
      { id: 'both_approaches', description: 'Оба подхода (top-down + bottom-up)' },
      { id: 'spread_within_3x', description: 'Разброс оценок ≤3x между подходами' },
      { id: 'cagr_sourced', description: 'CAGR указан с источником' },
      { id: 'sources_fresh', description: 'Даты отчётов не старше 2 лет' },
      { id: 'som_realistic', description: 'SOM обоснован реалистично' },
    ],
    retryHintByCriterion: {
      tam_sam_som_present:
        'Добавь недостающие TAM/SAM/SOM с единой валютой, периодом и описанием сегмента.',
      both_approaches:
        'Сделай отдельные top-down и bottom-up расчеты с явными шагами и формулами.',
      spread_within_3x:
        'Сократи разброс через пересмотр допущений и проверку объема целевого сегмента.',
      cagr_sourced:
        'Добавь CAGR с явной датой и ссылкой на источник, не старше 2 лет.',
      sources_fresh:
        'Заменяй устаревшие источники на более свежие публичные отчеты и датасеты.',
      som_realistic:
        'Обоснуй SOM через capacity, GTM-каналы и ограничения по продажам на старте.',
    },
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
      'Собери конкурентную карту для [продукт] в нише [ниша] и географии [география].',
      'Включи прямых, косвенных и заменяющих конкурентов; для каждого укажи цену, ключевые фичи, трафик/видимость, отзывы и слабые стороны.',
      'Отдельно покажи незакрытые потребности и возможную дифференциацию продукта.',
      'Формат результата: (1) Сводка рынка, (2) Матрица конкурентов, (3) Анализ отзывов/болей, (4) Пустые ниши и проверка их реализуемости, (5) Источники.',
    ].join(' '),
    criticPrompt: [
      'Проверь релевантность: конкуренты действительно решают ту же задачу, что [продукт].',
      'Проверь полноту матрицы и наличие пропущенных лидеров рынка по независимому поиску.',
      'Проверь согласованность цены/трафика/фич и ссылок на источники.',
      'Калибровка: ACCEPT только когда пустые ниши доказаны фактами, а не предположениями.',
    ].join(' '),
    checklist: [
      { id: 'direct_competitors_5', description: '≥5 прямых конкурентов найдено' },
      { id: 'indirect_competitors_2', description: '≥2 косвенных / заменителя' },
      { id: 'pricing_features_traffic', description: 'У каждого: цена + фичи + трафик' },
      { id: 'traffic_data', description: 'Данные о трафике из SimilarWeb или аналога' },
      { id: 'empty_niches_2', description: 'Найдены ≥2 пустые ниши' },
      { id: 'matrix_complete', description: 'Матрица заполнена без пропусков' },
    ],
    retryHintByCriterion: {
      direct_competitors_5:
        'Добавь недостающих прямых конкурентов с подтверждением, что они решают ту же JTBD-задачу.',
      indirect_competitors_2:
        'Добавь минимум 2 заменителя (альтернативный способ решения боли) с обоснованием.',
      pricing_features_traffic:
        'Для каждого конкурента заполни все поля: цена, фичи, канал дистрибуции, трафик/видимость.',
      traffic_data:
        'Приведи трафик из SimilarWeb/аналогов и укажи период измерения.',
      empty_niches_2:
        'Сформулируй две пустые ниши, подтвержденные жалобами пользователей и низким покрытием конкурентами.',
      matrix_complete:
        'Проверь матрицу на пропуски и несовместимые категории.',
    },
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
      'Построй базовую юнит-экономику для [продукт] в нише [ниша] с учетом стадии pre-seed.',
      'Оцени CAC, LTV, churn, gross margin, payback period и средний чек на базе публичных бенчмарков.',
      'Сделай 3 сценария (консервативный/базовый/оптимистичный) и покажи, какие допущения двигают экономику сильнее всего.',
      'Формат результата: (1) TL;DR, (2) Таблица метрик, (3) 12-месячный P&L, (4) Сценарный анализ, (5) Риски модели, (6) Источники.',
    ].join(' '),
    criticPrompt: [
      'Проверь релевантность: экономика относится к [продукт] и его целевому сегменту, а не к случайному SaaS-бенчмарку.',
      'Проверь математическую целостность P&L и связность метрик CAC/LTV/churn/margin.',
      'Проверь, что бенчмарки привязаны к похожим компаниям и актуальны по времени.',
      'Калибровка: ACCEPT только если модель пригодна для принятия раннего go/no-go решения.',
    ].join(' '),
    checklist: [
      { id: 'cac_ltv_present', description: 'CAC, LTV, LTV/CAC — всё заполнено' },
      { id: 'benchmarks_sourced', description: 'Бенчмарки из ≥3 источников' },
      { id: 'ltv_cac_ratio', description: 'LTV/CAC >3 (иначе — красный флаг)' },
      { id: 'pnl_12m', description: 'P&L построен на 12 месяцев' },
      { id: 'assumptions_sourced', description: 'Указаны допущения и их источники' },
      { id: 'check_realistic', description: 'Чек реалистичен для сегмента' },
    ],
    retryHintByCriterion: {
      cac_ltv_present:
        'Добавь полный набор CAC, LTV и LTV/CAC с единицами и периодом измерения.',
      benchmarks_sourced:
        'Подкрепи каждую ключевую метрику минимум тремя релевантными источниками.',
      ltv_cac_ratio:
        'Пересчитай LTV/CAC через реалистичный churn и валовую маржу; явно покажи формулу.',
      pnl_12m:
        'Построй 12-месячный P&L с выручкой, COGS, OPEX и точкой безубыточности.',
      assumptions_sourced:
        'Перечисли допущения по отдельным строкам и приложи ссылку-основание к каждому.',
      check_realistic:
        'Проверь, что средний чек соответствует бюджету целевого сегмента и текущим альтернативам.',
    },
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
      'Проверь наличие и динамику спроса на [продукт/тему] в географии [география].',
      'Собери сигналы намерения купить: поисковый спрос, обсуждения проблем, интерес к аналогам, готовность оставить заявку/подписку.',
      'Отделяй информационный интерес от коммерческого намерения.',
      'Формат результата: (1) TL;DR, (2) Тренд спроса, (3) Ключевые запросы и интент, (4) Соцсигналы и сообщества, (5) Сезонность, (6) Источники.',
    ].join(' '),
    criticPrompt: [
      'Проверь релевантность: сигналы спроса действительно относятся к [продукт/теме], а не к смежной тематике.',
      'Проверь баланс информационного и коммерческого интента; коммерческий спрос должен быть явно показан.',
      'Проверь свежесть и живость сообществ, где обсуждается проблема пользователя.',
      'Калибровка: ACCEPT только если есть убедимые признаки потенциальной платежеспособности сегмента.',
    ].join(' '),
    checklist: [
      { id: 'trends_up_or_stable', description: 'Google Trends — тренд вверх или стабильный' },
      { id: 'keywords_10', description: '≥10 ключевых запросов с частотностью' },
      { id: 'discussions_3', description: '≥3 ветки обсуждений (Reddit/форумы)' },
      { id: 'seasonality_noted', description: 'Сезонность учтена' },
      { id: 'competitor_queries_compared', description: 'Сравнение с конкурентными запросами' },
      { id: 'data_fresh', description: 'Данные не старше 6 мес' },
    ],
    retryHintByCriterion: {
      trends_up_or_stable:
        'Добавь график/сводку тренда по 24+ месяцам и поясни, почему динамика приемлема.',
      keywords_10:
        'Собери минимум 10 релевантных запросов с частотностью и указанием коммерческого интента.',
      discussions_3:
        'Приведи не менее 3 свежих обсуждений боли пользователя из профильных сообществ.',
      seasonality_noted:
        'Добавь сезонные пики/провалы и влияние сезонности на GTM-план.',
      competitor_queries_compared:
        'Сравни брендовые/категорийные запросы продукта и ключевых конкурентов.',
      data_fresh:
        'Обнови выборку данными не старше 6 месяцев, приоритетно за последние 90 дней.',
    },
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
      'Оцени барьеры входа и риски для [продукт] на рынке [рынок/география].',
      'Покрой четыре группы: регуляторные, патентные/IP, лицензии/сертификация, технологические и операционные.',
      'Для каждого риска укажи вероятность, влияние, горизонт проявления и план митигации.',
      'Формат результата: (1) Risk register, (2) Killer-risks, (3) План митигации и owner, (4) Что можно проверить в безопасном R&D без выхода в full-scale hardware, (5) Источники.',
    ].join(' '),
    criticPrompt: [
      'Проверь релевантность: риски относятся к конкретному продукту [продукт] и его сценарию запуска.',
      'Проверь полноту: все типы барьеров разобраны, а не ограничены общими юридическими фразами.',
      'Проверь качество патентного и правового блока: есть ссылки на нормы, реестры, релевантные кейсы.',
      'Калибровка: REJECT, если есть killer-risk без реалистичной митигации и плана безопасной проверки.',
    ].join(' '),
    checklist: [
      { id: 'all_barrier_types', description: 'Все 4 типа барьеров проверены' },
      { id: 'risk_levels', description: 'Каждый риск: уровень + обоснование' },
      { id: 'patent_search', description: 'Патентный поиск выполнен' },
      { id: 'mitigation_per_risk', description: 'Митигация предложена для каждого' },
      { id: 'killer_risks_flagged', description: 'Killer-риски (если есть) явно выделены' },
      { id: 'legal_sourced', description: 'Правовые требования со ссылками' },
    ],
    retryHintByCriterion: {
      all_barrier_types:
        'Покрой каждый тип барьера отдельным подразделом и добавь ссылку на источник по каждому типу.',
      risk_levels:
        'Для каждого риска укажи вероятность, влияние и приоритет (например, High/Medium/Low).',
      patent_search:
        'Добавь конкретные результаты патентного поиска: ключевые семейства, юрисдикции, выводы.',
      mitigation_per_risk:
        'Для каждого риска укажи конкретную митигацию, владельца и срок проверки.',
      killer_risks_flagged:
        'Явно выдели killer-risks и условия, при которых проект должен получить no-go.',
      legal_sourced:
        'Добавь ссылки на регуляторные документы, реестры лицензий и официальные требования.',
    },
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

export function getRetryHint(stepNumber: number, criterionId: string): string | null {
  const step = getStepDefinition(stepNumber);
  if (!step) return null;
  return step.retryHintByCriterion[criterionId] ?? null;
}
