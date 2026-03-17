# Спецификация: Idea Management Layer для Noviplan

## Цель

Расширить Noviplan уровнями **Инициация** и **Оценка** идеи. Полный цикл: идея → оценка → решение → проект. Детальная техническая спека — в `.cursorrules` (кладётся в корень репо, Cursor читает автоматически).

---

## Что добавляем

| Сущность | Таблицы | Назначение |
|----------|---------|------------|
| Идея | `ideas` | Паспорт идеи + Goal + статусная машина |
| Задачи идеи | `idea_tasks` | Исследования, проверки (human / agent) |
| Артефакты | `idea_artifacts` | Документы, анализы, брифы |
| Комментарии | `idea_comments` | Обсуждение идеи и задач |

Единственное изменение существующей таблицы: добавить `ideaCounter` в `workspaces`.

---

## Статусная машина идеи

```
draft → evaluating → researching → decided → promoted (→ Project)
                                           → rejected
                                           → paused
```

Promote создаёт Project (существующая сущность Noviplan) с дефолтными колонками Kanban.

---

## 6 ошибок первой версии спеки (исправлены)

1. **SQLite не был описан** — Noviplan требует зеркальную SQLite-схему для каждой таблицы с `sqliteUuid`, `sqliteTimestamp`, `text({ enum })` вместо `pgEnum`
2. **i18n игнорировалась** — вся кодовая база использует `t()` с файлом `messages.ts` (ru + en), нельзя хардкодить строки
3. **ideaCounter vs "не трогать таблицы"** — противоречие убрано, `ideaCounter` в workspaces — единственное разрешённое изменение
4. **pgEnum pattern** — `priorityEnum` уже определён в `tasks.ts`, нужно реиспользовать или вынести в общий модуль
5. **Next.js 16 Promise params** — API routes используют `await params` (не деструктуризация напрямую)
6. **Export pattern PG/SQLite** — PG index реэкспортирует из `../`, SQLite из `./`

---

## Промпты для Cursor (5 шагов)

### Шаг 1 — Schema + Validators

> Прочитай .cursorrules. Создай DB schema для idea management.
>
> Создай 4 файла для PostgreSQL: `src/db/schema/ideas.ts` (таблицы ideas, ideaTasks, ideaArtifacts, ideaComments со всеми pgEnum и relations).
>
> Создай 4 зеркальных файла для SQLite: `src/db/schema/sqlite/ideas.ts` (те же таблицы но через sqliteTable, text({ enum }), sqliteUuid, sqliteTimestamp из `./helpers`).
>
> Добавь `ideaCounter: integer('idea_counter').notNull().default(0)` в workspaces — и в PG файл `src/db/schema/workspaces.ts`, и в SQLite файл `src/db/schema/sqlite/workspaces.ts`.
>
> Обнови экспорт: добавь `export * from '../ideas'` в `src/db/schema/pg/index.ts`, добавь `export * from './ideas'` в `src/db/schema/sqlite/index.ts`, добавь type-cast экспорты для ideas, ideaTasks, ideaArtifacts, ideaComments + Relations в `src/db/schema/index.ts`.
>
> Добавь все валидаторы (createIdeaSchema, updateIdeaSchema, decideIdeaSchema, createIdeaTaskSchema, updateIdeaTaskSchema, createIdeaArtifactSchema, createIdeaCommentSchema) в `src/lib/validators.ts`.
>
> Следуй точным паттернам из существующих таблиц tasks, projects, comments.

### Шаг 2 — i18n

> Добавь i18n ключи для idea management в `src/lib/i18n/messages.ts`.
>
> Обнови тип `MessageKey` — добавь ключи: `sidebar.ideas`, `ideas.title`, `ideas.newIdea`, `ideas.statusDraft`, `ideas.statusEvaluating`, `ideas.statusResearching`, `ideas.statusDecided`, `ideas.statusPromoted`, `ideas.statusRejected`, `ideas.statusPaused`, `ideas.goal`, `ideas.goalPlaceholder`, `ideas.promote`, `ideas.reject`, `ideas.pause`, `ideas.decisionNote`, `ideas.decisionNotePlaceholder`, `ideas.promoteConfirm`, `ideas.tasks`, `ideas.artifacts`, `ideas.comments`, `ideas.newTask`, `ideas.newArtifact`, `ideas.executorHuman`, `ideas.executorAgent`, `ideas.artifactResearch`, `ideas.artifactDocument`, `ideas.artifactAnalysis`, `ideas.artifactBrief`, `ideas.artifactOther`, `ideas.promotedToProject`, `ideas.noIdeas`, `ideas.passport`.
>
> Добавь переводы в messages.ru и messages.en.

### Шаг 3 — API

> Создай API routes для Ideas:
> - `src/app/api/ideas/route.ts` — GET (список по workspaceId + фильтр status) и POST (создание с auto-increment ideaCounter по паттерну taskCounter из projects)
> - `src/app/api/ideas/[ideaId]/route.ts` — GET (идея со связями), PATCH, DELETE
> - `src/app/api/ideas/[ideaId]/decide/route.ts` — POST: принимает `{ decision: 'promote'|'reject'|'pause', decisionNote }`. При promote — создать Project с дефолтными колонками (паттерн из POST /api/projects), обновить idea.status='promoted', idea.promotedProjectId.
>
> Создай API routes для вложенных сущностей:
> - `src/app/api/ideas/[ideaId]/tasks/route.ts` — GET, POST
> - `src/app/api/ideas/[ideaId]/tasks/[taskId]/route.ts` — PATCH, DELETE
> - `src/app/api/ideas/[ideaId]/artifacts/route.ts` — GET, POST
> - `src/app/api/ideas/[ideaId]/artifacts/[artifactId]/route.ts` — PATCH, DELETE
> - `src/app/api/ideas/[ideaId]/comments/route.ts` — GET (с опциональным фильтром ideaTaskId), POST
>
> Используй: `requireAuth()`, `requireWorkspaceMember()`, `jsonOk()`, `jsonError()`, `handleApiError()`.
> Next.js 16 pattern: `type Params = { params: Promise<{ ideaId: string }> }`, потом `const { ideaId } = await params`.

### Шаг 4 — Hooks + Sidebar + Idea Board

> Создай hooks по паттерну `src/hooks/useTasks.ts`:
> - `src/hooks/useIdeas.ts` — fetch, create, update, delete идей
> - `src/hooks/useIdeaTasks.ts` — CRUD задач идеи
> - `src/hooks/useIdeaArtifacts.ts` — CRUD артефактов
>
> Добавь пункт "Идеи" в Sidebar (`src/components/layout/Sidebar.tsx`):
> - Иконка: `Lightbulb` из lucide-react (добавь в импорты)
> - Место: между ссылкой Tasks и секцией Projects
> - Текст: `{t('sidebar.ideas')}`
> - href: `/${workspaceSlug}/ideas`
> - Active state: `pathname === ... || pathname.startsWith(...)`
>
> Создай страницу Idea Board: `src/app/(dashboard)/[workspaceSlug]/ideas/page.tsx`
> - 'use client'
> - Канбан с 4 колонками по статусам: Draft, Evaluating, Researching, Decided
> - Drag-and-drop через @dnd-kit (паттерн как Board.tsx)
> - Карточки: slug, title, priority badge, автор
> - Кнопка "Новая идея" → модалка CreateIdeaModal
>
> Компоненты в `src/components/idea/`:
> IdeaBoard.tsx, IdeaCard.tsx, CreateIdeaModal.tsx

### Шаг 5 — Страница идеи

> Создай страницу идеи: `src/app/(dashboard)/[workspaceSlug]/ideas/[ideaId]/page.tsx`
>
> 4 секции:
> 1. **Паспорт** — заголовок (editable), описание (TipTap или textarea), Goal (text), приоритет (dropdown), статус (badge), автор
> 2. **Задачи** — список IdeaTaskItem: checkbox статуса, title, assignee/agent badge, priority. Кнопка "Новая задача" → CreateIdeaTaskModal (выбор human/agent)
> 3. **Артефакты** — список карточек: title, type badge, author, date. Кнопка "Новый артефакт" → CreateArtifactModal
> 4. **Комментарии** — лента: автор + время + текст. Input + кнопка "Отправить"
>
> Кнопки действий (в хедере страницы):
> - "Превратить в проект" → DecideModal(promote) — только из decided
> - "Отклонить" → DecideModal(reject) — с обязательным decisionNote
> - "На паузу" → DecideModal(pause) — с обязательным decisionNote
>
> Если идея promoted — показать ссылку на проект.
>
> Компоненты: IdeaPassport.tsx, IdeaTaskList.tsx, IdeaTaskItem.tsx, IdeaArtifactList.tsx, IdeaComments.tsx, CreateIdeaTaskModal.tsx, CreateArtifactModal.tsx, DecideModal.tsx

---

## Границы MVP

### Входит
- Полная CRUD для ideas, tasks, artifacts, comments
- Idea Board с drag-and-drop
- Страница идеи со всеми секциями
- Promote/Reject/Pause flow
- i18n (ru + en)
- Dual DB support (PG + SQLite)

### НЕ входит
- Agent Gateway (только заглушки)
- Перенос задач при promote
- Файловые вложения
- WebSocket real-time
- Полнотекстовый поиск
- MCP инструменты для идей
