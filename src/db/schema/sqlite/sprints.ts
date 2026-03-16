import { relations } from 'drizzle-orm';
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';
import { sqliteDate, sqliteTimestamp, sqliteUuid } from './helpers';

const sprintStatusValues = ['planning', 'active', 'completed'] as const;

export const sprints = sqliteTable(
  'sprints',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    goal: text('goal'),
    status: text('status', { enum: sprintStatusValues }).notNull().default('planning'),
    startDate: sqliteDate('start_date'),
    endDate: sqliteDate('end_date'),
    createdAt: sqliteTimestamp('created_at').notNull(),
  },
  (table) => [index('idx_sprints_project').on(table.projectId)],
);

export const sprintsRelations = relations(sprints, ({ one }) => ({
  project: one(projects, {
    fields: [sprints.projectId],
    references: [projects.id],
  }),
}));
