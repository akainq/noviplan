# Lean PM — Архитектура системы управления проектами

## 1. Обзор

Минималистичная система управления проектами в духе Lean: доска с кастомными колонками-статусами, проекты, спринты, backlog. Мультипользовательская с назначением исполнителей. На Русском языке

**Стек:** Next.js 16.1.6, Tailwind CSS, PostgreSQL, Drizzle ORM, S3-совместимое хранилище.

---

## 2. Иерархия сущностей

```
Workspace
├── Members (users + role)
├── Projects
│   ├── Columns (кастомные статусы, сортируемые)
│   ├── Tags (метки проекта)
│   ├── Sprints
│   │   └── Tasks
│   └── Backlog (tasks без sprint)
│       └── Tasks
│           ├── Assignee
│           ├── Priority
│           ├── Deadline
│           ├── Tags
│           ├── Comments
│           └── Attachments (S3)
```

---

## 3. Роли (минимальные)

| Роль | Описание |
|------|----------|
| `owner` | Создатель workspace. Полный доступ, управление участниками |
| `member` | Работа с задачами, комментарии, просмотр всего в workspace |

> Lean: двух ролей достаточно. `admin` можно добавить позже если понадобится.

---

## 4. Схема базы данных (Drizzle)

### 4.1 Users & Workspaces

```typescript
// src/db/schema/users.ts
import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id:        uuid('id').primaryKey().defaultRandom(),
  email:     varchar('email', { length: 255 }).notNull().unique(),
  name:      varchar('name', { length: 255 }).notNull(),
  avatarUrl: varchar('avatar_url', { length: 512 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

```typescript
// src/db/schema/workspaces.ts
import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';

export const workspaceRoleEnum = pgEnum('workspace_role', ['owner', 'member']);

export const workspaces = pgTable('workspaces', {
  id:        uuid('id').primaryKey().defaultRandom(),
  name:      varchar('name', { length: 255 }).notNull(),
  slug:      varchar('slug', { length: 100 }).notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const workspaceMembers = pgTable('workspace_members', {
  id:          uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  userId:      uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role:        workspaceRoleEnum('role').notNull().default('member'),
  joinedAt:    timestamp('joined_at').defaultNow().notNull(),
});
```

### 4.2 Projects

```typescript
// src/db/schema/projects.ts
import { pgTable, uuid, varchar, text, timestamp } from 'drizzle-orm/pg-core';

export const projects = pgTable('projects', {
  id:          uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  name:        varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  createdAt:   timestamp('created_at').defaultNow().notNull(),
  updatedAt:   timestamp('updated_at').defaultNow().notNull(),
});
```

### 4.3 Columns (кастомные статусы)

```typescript
// src/db/schema/columns.ts
import { pgTable, uuid, varchar, integer } from 'drizzle-orm/pg-core';

export const columns = pgTable('columns', {
  id:        uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  name:      varchar('name', { length: 100 }).notNull(),
  color:     varchar('color', { length: 7 }),  // hex, e.g. #3B82F6
  position:  integer('position').notNull(),     // порядок на доске
});
```

> При создании проекта автоматически создаём дефолтные колонки: `To Do (0)`, `In Progress (1)`, `Done (2)`.

### 4.4 Sprints

```typescript
// src/db/schema/sprints.ts
import { pgTable, uuid, varchar, date, timestamp } from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';

export const sprintStatusEnum = pgEnum('sprint_status', ['planning', 'active', 'completed']);

export const sprints = pgTable('sprints', {
  id:        uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  name:      varchar('name', { length: 255 }).notNull(),
  goal:      varchar('goal', { length: 500 }),
  status:    sprintStatusEnum('status').notNull().default('planning'),
  startDate: date('start_date'),
  endDate:   date('end_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

### 4.5 Tasks

```typescript
// src/db/schema/tasks.ts
import { pgTable, uuid, varchar, text, integer, date, timestamp } from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';

export const priorityEnum = pgEnum('priority', ['low', 'medium', 'high', 'urgent']);

export const tasks = pgTable('tasks', {
  id:         uuid('id').primaryKey().defaultRandom(),
  projectId:  uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  columnId:   uuid('column_id').notNull().references(() => columns.id),
  sprintId:   uuid('sprint_id').references(() => sprints.id, { onDelete: 'set null' }), // null = backlog
  assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
  title:      varchar('title', { length: 500 }).notNull(),
  description:text('description'),
  priority:   priorityEnum('priority').default('medium'),
  deadline:   date('deadline'),
  position:   integer('position').notNull(),  // порядок внутри колонки
  createdAt:  timestamp('created_at').defaultNow().notNull(),
  updatedAt:  timestamp('updated_at').defaultNow().notNull(),
});
```

### 4.6 Tags

```typescript
// src/db/schema/tags.ts
import { pgTable, uuid, varchar } from 'drizzle-orm/pg-core';

export const tags = pgTable('tags', {
  id:        uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  name:      varchar('name', { length: 50 }).notNull(),
  color:     varchar('color', { length: 7 }),  // hex
});

export const taskTags = pgTable('task_tags', {
  taskId: uuid('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
  tagId:  uuid('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
});
// + composite primary key (taskId, tagId)
```

### 4.7 Comments

```typescript
// src/db/schema/comments.ts
import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core';

export const comments = pgTable('comments', {
  id:        uuid('id').primaryKey().defaultRandom(),
  taskId:    uuid('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
  authorId:  uuid('author_id').notNull().references(() => users.id),
  content:   text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
```

### 4.8 Attachments

```typescript
// src/db/schema/attachments.ts
import { pgTable, uuid, varchar, integer, timestamp } from 'drizzle-orm/pg-core';

export const attachments = pgTable('attachments', {
  id:          uuid('id').primaryKey().defaultRandom(),
  taskId:      uuid('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
  uploaderId:  uuid('uploader_id').notNull().references(() => users.id),
  fileName:    varchar('file_name', { length: 255 }).notNull(),
  fileSize:    integer('file_size').notNull(),         // bytes
  mimeType:    varchar('mime_type', { length: 100 }).notNull(),
  s3Key:       varchar('s3_key', { length: 512 }).notNull(),
  createdAt:   timestamp('created_at').defaultNow().notNull(),
});
```

---

## 5. ER-диаграмма (связи)

```
workspaces 1──N workspace_members N──1 users
workspaces 1──N projects
projects   1──N columns
projects   1──N sprints
projects   1──N tags
projects   1──N tasks
columns    1──N tasks
sprints    1──N tasks (nullable → backlog)
users      1──N tasks (assignee, nullable)
tasks      1──N comments
tasks      1──N attachments
tasks      N──N tags (через task_tags)
users      1──N comments (author)
users      1──N attachments (uploader)
```

---

## 6. Структура проекта (Next.js App Router)

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   └── [workspaceSlug]/
│   │       ├── layout.tsx              # sidebar с проектами
│   │       ├── page.tsx                # overview workspace
│   │       └── [projectId]/
│   │           ├── page.tsx            # redirect → board
│   │           ├── board/page.tsx      # канбан-доска
│   │           ├── backlog/page.tsx    # список задач без спринта
│   │           ├── sprints/page.tsx    # список спринтов
│   │           └── settings/page.tsx   # колонки, теги, участники
│   └── api/
│       ├── workspaces/
│       │   ├── route.ts                # POST create
│       │   └── [workspaceId]/
│       │       ├── route.ts            # GET, PATCH, DELETE
│       │       └── members/route.ts    # GET, POST, DELETE
│       ├── projects/
│       │   ├── route.ts                # POST create
│       │   └── [projectId]/
│       │       ├── route.ts            # GET, PATCH, DELETE
│       │       ├── columns/route.ts    # GET, POST, PATCH, DELETE
│       │       ├── sprints/route.ts    # GET, POST
│       │       ├── tags/route.ts       # GET, POST, PATCH, DELETE
│       │       └── tasks/
│       │           ├── route.ts        # GET (filtered), POST
│       │           └── [taskId]/
│       │               ├── route.ts        # GET, PATCH, DELETE
│       │               ├── comments/route.ts    # GET, POST
│       │               ├── attachments/route.ts # GET, POST, DELETE
│       │               └── move/route.ts        # PATCH (смена колонки/позиции)
│       ├── sprints/
│       │   └── [sprintId]/route.ts     # PATCH, DELETE
│       └── upload/
│           └── presign/route.ts        # GET presigned URL для S3
│
├── db/
│   ├── index.ts                        # drizzle client
│   ├── schema/
│   │   ├── index.ts                    # re-export всего
│   │   ├── users.ts
│   │   ├── workspaces.ts
│   │   ├── projects.ts
│   │   ├── columns.ts
│   │   ├── sprints.ts
│   │   ├── tasks.ts
│   │   ├── tags.ts
│   │   ├── comments.ts
│   │   └── attachments.ts
│   └── migrations/
│
├── lib/
│   ├── auth.ts                         # сессии, middleware
│   ├── s3.ts                           # S3 client, presigned URLs
│   └── utils.ts
│
├── components/
│   ├── board/
│   │   ├── Board.tsx                   # канбан-контейнер
│   │   ├── Column.tsx                  # колонка со списком задач
│   │   ├── TaskCard.tsx                # карточка задачи
│   │   └── TaskModal.tsx               # детали задачи (описание, комменты, файлы)
│   ├── sprint/
│   │   ├── SprintList.tsx
│   │   └── SprintCard.tsx
│   ├── common/
│   │   ├── Avatar.tsx
│   │   ├── PriorityBadge.tsx
│   │   └── TagBadge.tsx
│   └── layout/
│       ├── Sidebar.tsx
│       └── Header.tsx
│
└── hooks/
    ├── useTasks.ts                     # CRUD + оптимистичные обновления
    ├── useColumns.ts
    └── useSprints.ts
```

---

## 7. Ключевые API-эндпоинты

### Tasks

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/projects/[id]/tasks?sprintId=&columnId=&assigneeId=` | Список задач с фильтрами. `sprintId=backlog` — задачи без спринта |
| `POST` | `/api/projects/[id]/tasks` | Создать задачу |
| `PATCH` | `/api/projects/[id]/tasks/[taskId]` | Обновить поля задачи |
| `PATCH` | `/api/projects/[id]/tasks/[taskId]/move` | Переместить: `{ columnId, position, sprintId? }` |
| `DELETE` | `/api/projects/[id]/tasks/[taskId]` | Удалить задачу |

### Columns

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/projects/[id]/columns` | Все колонки проекта |
| `POST` | `/api/projects/[id]/columns` | Добавить колонку |
| `PATCH` | `/api/projects/[id]/columns` | Batch-обновление (переименование, порядок) |
| `DELETE` | `/api/projects/[id]/columns?columnId=&moveToId=` | Удалить + перенести задачи |

### Sprints

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/projects/[id]/sprints` | Все спринты проекта |
| `POST` | `/api/projects/[id]/sprints` | Создать спринт |
| `PATCH` | `/api/sprints/[id]` | Обновить (название, даты, статус) |
| `DELETE` | `/api/sprints/[id]` | Удалить (задачи → backlog) |

---

## 8. Drag & Drop — подход к позиционированию

Используем **integer position** с перенумерацией при перемещении:

```typescript
// При перемещении задачи в колонку на позицию targetIndex:
// 1. Убираем задачу из старой колонки
// 2. Вставляем в новую, сдвигая остальные
// 3. Перенумеровываем позиции в обеих колонках (0, 1, 2, ...)

// Оптимистичное обновление на клиенте → подтверждение с сервера
```

> Альтернатива — fractional indexing (lexorank). Можно перейти позже при необходимости, integer проще для старта.

---

## 9. Аутентификация

Рекомендация для Lean-старта: **NextAuth.js (Auth.js v5)** с credentials или OAuth (Google). Хранит сессии в БД (adapter для Drizzle есть). Не нужно писать свой auth.

---

## 10. S3 Attachments — flow

```
Client                    Server                    S3
  │                         │                        │
  ├─ GET /api/upload/presign ─►│                     │
  │  {fileName, mimeType}   │                        │
  │                         ├─ generate presigned PUT─►│
  │◄─ {uploadUrl, s3Key} ───┤                        │
  │                         │                        │
  ├─ PUT uploadUrl ──────────────────────────────────►│
  │  (file bytes)           │                        │
  │                         │                        │
  ├─ POST /api/.../attachments─►│                    │
  │  {s3Key, fileName, ...} │                        │
  │                         ├─ INSERT attachment row  │
  │◄─ attachment record ────┤                        │
```

---

## 11. Что НЕ включаем сейчас (Lean)

- Подзадачи / чеклисты — добавим если нужно
- Activity log / история изменений
- Уведомления (email/push)
- Кастомные поля задач
- Множественные assignees
- Права на уровне проекта (пока workspace-level)
- Фильтры / сохранённые виды доски
- Время / time tracking

Каждый из этих пунктов можно добавить инкрементально, не ломая существующую схему.

---

## 12. Индексы (рекомендуемые)

```sql
CREATE INDEX idx_tasks_project_column ON tasks (project_id, column_id);
CREATE INDEX idx_tasks_project_sprint ON tasks (project_id, sprint_id);
CREATE INDEX idx_tasks_assignee ON tasks (assignee_id);
CREATE INDEX idx_comments_task ON comments (task_id);
CREATE INDEX idx_attachments_task ON attachments (task_id);
CREATE INDEX idx_workspace_members_user ON workspace_members (user_id);
CREATE INDEX idx_columns_project ON columns (project_id);
CREATE INDEX idx_sprints_project ON sprints (project_id);
CREATE INDEX idx_task_tags_task ON task_tags (task_id);
CREATE INDEX idx_task_tags_tag ON task_tags (tag_id);
```
