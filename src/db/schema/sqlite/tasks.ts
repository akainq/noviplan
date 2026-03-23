import { relations } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';
import { columns } from './columns';
import { sprints } from './sprints';
import { users } from './users';
import { sqliteBoolean, sqliteDate, sqliteTimestamp, sqliteUuid } from './helpers';

const priorityValues = ['low', 'medium', 'high', 'urgent'] as const;
const estimateUnitValues = ['hours', 'days', 'weeks', 'months', 'story_points'] as const;
const executorTypeValues = ['human', 'agent'] as const;
const agentStatusValues = ['idle', 'estimating', 'queued', 'running', 'done', 'failed'] as const;

export const tasks = sqliteTable(
  'tasks',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    columnId: text('column_id')
      .notNull()
      .references(() => columns.id),
    sprintId: text('sprint_id').references(() => sprints.id, { onDelete: 'set null' }),
    assigneeId: text('assignee_id').references(() => users.id, { onDelete: 'set null' }),
    number: integer('number').notNull().default(0),
    slug: text('slug').notNull().default(''),
    title: text('title').notNull(),
    description: text('description'),
    priority: text('priority', { enum: priorityValues }).default('medium'),
    deadline: sqliteDate('deadline'),
    estimateValue: text('estimate_value'),
    estimateUnit: text('estimate_unit', { enum: estimateUnitValues }),
    trackedSeconds: integer('tracked_seconds').notNull().default(0),
    isTimerRunning: sqliteBoolean('is_timer_running').notNull().default(false),
    timerStartedAt: integer('timer_started_at', { mode: 'timestamp_ms' }),
    position: integer('position').notNull(),
    executorType: text('executor_type', { enum: executorTypeValues }).default('human'),
    agentSkillId: text('agent_skill_id'),
    agentStatus: text('agent_status', { enum: agentStatusValues }),
    agentResult: text('agent_result'),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [
    index('idx_tasks_project_column').on(table.projectId, table.columnId),
    index('idx_tasks_project_sprint').on(table.projectId, table.sprintId),
    index('idx_tasks_assignee').on(table.assigneeId),
  ],
);

export const tasksRelations = relations(tasks, ({ one }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  column: one(columns, {
    fields: [tasks.columnId],
    references: [columns.id],
  }),
  sprint: one(sprints, {
    fields: [tasks.sprintId],
    references: [sprints.id],
  }),
  assignee: one(users, {
    fields: [tasks.assigneeId],
    references: [users.id],
  }),
}));
