# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Lean PM — минималистичный инструмент управления проектами (канбан-доски, спринты, задачи). Next.js 16 full-stack приложение с PostgreSQL. Весь UI на русском языке.

## Commands

```bash
npm run dev          # Dev server (hot reload)
npm run build        # Production build
npm run lint         # ESLint
npm run db:generate  # Generate Drizzle migrations from schema changes
npm run db:migrate   # Apply migrations to database
npm run db:push      # Sync schema directly (dev only, no migration files)
npm run db:studio    # Drizzle Studio — GUI для просмотра БД
```

Тестов нет.

## Architecture

**Stack**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + Drizzle ORM + PostgreSQL + NextAuth v5 (beta)

### Routing & Layout

App Router с route groups:
- `(auth)` — `/login`, `/register` (публичные)
- `(dashboard)` — `/[workspaceSlug]/...` (защищённые, layout с Sidebar + Header)
- `/workspaces` — выбор/создание workspace
- `/invite/[token]` — приглашения

Dashboard вложенность: `[workspaceSlug] → [projectId] → board | backlog | sprints | tasks/[taskId] | settings`

### Data Flow

1. Client components используют custom hooks (`useTasks`, `useColumns`, `useSprints`) для CRUD
2. Hooks вызывают REST API (`/api/projects/[id]/tasks`, etc.)
3. API routes: Zod валидация → auth проверка → Drizzle ORM запрос → JSON ответ
4. Kanban drag & drop использует optimistic updates с rollback при ошибке сервера

### Database (Drizzle ORM)

Схема в `src/db/schema/` — 12 таблиц: users, workspaces, workspace_members, workspace_invites, projects, columns, sprints, tasks, tags, task_tags, comments, attachments, status_log.

Клиент Drizzle в `src/db/index.ts`. Драйвер: `postgres` (postgres.js).

При создании проекта автоматически создаются дефолтные колонки (To Do, In Progress, Done). Задачи имеют auto-increment номер в рамках проекта (slug = `PREFIX-N`).

### Auth

NextAuth v5 с JWT strategy. Providers: Credentials (bcryptjs) + Google OAuth (опционально). Drizzle adapter. Session расширен полем `user.id` (см. `src/types/next-auth.d.ts`).

Проверки доступа: `requireAuth()` → `requireWorkspaceMember()` → `requireWorkspaceOwner()` (в `src/lib/api-utils.ts`).

### Key Libraries

- **@dnd-kit** — drag & drop для канбан-доски (integer-based positioning)
- **@tiptap** — rich text editor для описаний задач
- **@aws-sdk/client-s3** — загрузка файлов через presigned URLs (S3-совместимое хранилище, MinIO для dev)
- **zod v4** — валидация на API routes (`src/lib/validators.ts`)
- **date-fns** — работа с датами
- **lucide-react** — иконки

### Conventions

- Path alias: `@/*` → `./src/*`
- Утилита `cn()` из `src/lib/utils.ts` для merge Tailwind классов
- API ответы: `jsonOk(data)` / `jsonError("message", status)` из `api-utils.ts`
- Стиль: Notion-like минимализм, CSS-переменные в `globals.css` (accent: `#2383e2`)
- Все пользовательские тексты, даты, ошибки — на русском языке (locale `ru-RU`)

## Environment Variables

Требуются в `.env.local`:
- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` — JWT secret для NextAuth
- `AUTH_URL` — Base URL приложения (e.g. `http://localhost:3000`)
- `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` — S3-совместимое хранилище
- `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` — опционально, для Google OAuth
