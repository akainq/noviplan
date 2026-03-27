# Как экспериментировать по шагам (Gemini / Claude / Replicate / Groq)

1) Что настраивать
Главная точка — src/lib/validation/step-llm-policy.ts:

VALIDATION_STEP_ROLE_POLICIES — основная матрица настройки по шагу и роли:
executor = валидатор (генерирует артефакт)
critic = критик (проверяет и выдает verdict)
VALIDATION_ROLE_TEMPLATES — опциональные шаблоны, чтобы быстрее собирать матрицу вручную.
Поддерживаемые провайдеры:

google
anthropic
replicate
groq
2) Переменные окружения
Минимум:

GEMINI_API_KEY
ANTHROPIC_API_KEY
REPLICATE_API_TOKEN (или REPLICATE_API_KEY)
GROQ_API_KEY
В .env.example это уже отражено.

1) Важный приоритет выбора
В рантайме для шага/роли сначала применяется VALIDATION_STEP_ROLE_POLICIES.
Fallback из src/lib/validation/llm-config.ts (google + gemini-3.1-flash-lite-preview) сработает только если для роли/шага provider/model не заданы в policy.

Опциональные шаблоны в step-llm-policy.ts:

cheap
balanced
quality_first
replicate_lab
groq_lab
Как правильно балансировать провайдеры
Базовый цикл эксперимента
Заполняете матрицу step -> role в VALIDATION_STEP_ROLE_POLICIES.
Для ускорения можно взять базу из VALIDATION_ROLE_TEMPLATES и точечно изменить model/provider.
Сравниваете:
долю ACCEPT у критика
число retry
длину/структуру артефактов
фактическую проверяемость ссылок
стоимость/латентность
Практичный микс (рекомендация)
segment_persona, demand_signals → executor на google
tam_sam_som, unit_economics, barriers_risks → critic на anthropic
replicate использовать как lab-слой для генерации альтернативных reasoning-стилей на отдельных шагах
Особенность Replicate
Для provider: 'replicate' у вас включен pre-research (src/lib/validation/pre-research.ts):

если есть GEMINI_API_KEY → подтягивает факты через Gemini search grounding;
иначе при наличии ANTHROPIC_API_KEY → через Claude web tools;
потом этот brief добавляется в prompt Replicate-модели.
Это важно: у Replicate в вашем runtime сейчас нет нативного tool-calling, поэтому качество сильно зависит от pre-research.
Это важно: у Groq в текущем runtime валидатора есть built-in web tools:

- для openai/gpt-oss-* используется browser_search;
- для groq/compound* доступны web_search + visit_website.

Поэтому pre-research для Groq теперь дополнительный слой, а не единственный способ получить внешние данные.

Что использует каждый шаг (валидатор и критик)
Ниже по src/lib/validation/step-definitions.ts + tool-mapping.ts.

Шаг 2 segment_persona (ЦА и персона)

Executor: базово web_search + web_fetch, обязательные каналы: deep research, LinkedIn, Statista, SimilarWeb, public reports.
Critic: базово search-only (проверка релевантности сегмента, источников, конкретики).
Шаг 3 tam_sam_som

Executor: web_search + web_fetch, каналы: Statista, Google Trends, Crunchbase, public reports.
Critic: проверка обеих методик (top-down/bottom-up), свежести источников, реалистичности SOM; обычно search-only при policy balanced.
Шаг 4 competitors

Executor: web_search + web_fetch, каналы: SimilarWeb, Firecrawl, отзывы (G2/Store), Product Hunt.
Critic: сверка полноты конкурентной матрицы и доказанности “пустых ниш”.
Шаг 5 unit_economics

Executor: web_search + web_fetch, каналы: Crunchbase, PitchBook, public reports, unit economics calculators.
Critic: проверка математики CAC/LTV/P&L, источников бенчмарков, реалистичности.
Шаг 6 demand_signals

Executor: web_search + web_fetch, каналы: Google Trends, keyword research, Reddit, Twitter/X, YouTube.
Critic: чаще search-only; проверяет коммерческий интент, свежесть данных, сезонность.
Шаг 7 barriers_risks

Executor: web_search + web_fetch, каналы: Google Patents, legal DB, license registries.
Critic: проверка полноты risk-register, killer-risks, юридической доказательной базы.
Шаблон точечной настройки шага
Пример: вручную задать шаг 4 через Replicate (без глобального preset):

export const VALIDATION_STEP_ROLE_POLICIES = {
  segment_persona: { ... },
  tam_sam_som: { ... },
  competitors: {
    executor: {
      provider: 'replicate',
      model: 'meta/meta-llama-3-70b-instruct',
      maxTokens: 4096,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['logical:market_data', 'logical:review_mining'],
      },
    },
    critic: {
      provider: 'anthropic',
      model: 'claude-sonnet-4-20250514',
      maxTokens: 2048,
      toolPolicy: { mode: 'override_allowlist', toolIds: ['claude:web_search'] },
    },
  },
  unit_economics: { ... },
  demand_signals: { ... },
  barriers_risks: { ... },
};
Если хотите, могу следующим сообщением дать вам готовую матрицу экспериментов на 2 недели (какие шаги и в каком порядке гонять на Replicate/Gemini/Claude, и какие метрики писать в табличку сравнения).

Актуальная схема 
2. Persona & Demand	Google	gemini-3.1-flash-lite-preview
3. TAM/SAM/SOM	Groq	deepseek-r1
4. Competitors	Google	gemini-3.1-flash
5. Unit Economics	DeepSeek	deepseek-v3.2
6. Barriers & Risks	Anthropic	claude-3.5-sonnet
КРИТИК (Все шаги)	Groq	deepseek-r1-distill-70b