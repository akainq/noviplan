import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  date,
  timestamp,
  index,
  numeric,
  boolean,
} from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { columns } from './columns';
import { sprints } from './sprints';
import { users } from './users';
import { relations } from 'drizzle-orm';
export const priorityEnum = pgEnum('priority', ['low', 'medium', 'high', 'urgent']);
export const estimateUnitEnum = pgEnum('estimate_unit', ['hours', 'days', 'weeks', 'months', 'story_points']);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    columnId: uuid('column_id')
      .notNull()
      .references(() => columns.id),
    sprintId: uuid('sprint_id').references(() => sprints.id, { onDelete: 'set null' }),
    assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
    number: integer('number').notNull().default(0),
    slug: varchar('slug', { length: 20 }).notNull().default(''),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    priority: priorityEnum('priority').default('medium'),
    deadline: date('deadline'),
    estimateValue: numeric('estimate_value', { precision: 10, scale: 2 }),
    estimateUnit: estimateUnitEnum('estimate_unit'),
    trackedSeconds: integer('tracked_seconds').notNull().default(0),
    isTimerRunning: boolean('is_timer_running').notNull().default(false),
    timerStartedAt: timestamp('timer_started_at'),
    position: integer('position').notNull(),
    executorType: varchar('executor_type', { length: 10 }).default('human'),
    agentSkillId: varchar('agent_skill_id', { length: 100 }),
    agentStatus: varchar('agent_status', { length: 20 }),
    agentResult: text('agent_result'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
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
