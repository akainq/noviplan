import { pgTable, uuid, varchar, date, timestamp, index } from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { relations } from 'drizzle-orm';

export const sprintStatusEnum = pgEnum('sprint_status', ['planning', 'active', 'completed']);

export const sprints = pgTable(
  'sprints',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    goal: varchar('goal', { length: 500 }),
    status: sprintStatusEnum('status').notNull().default('planning'),
    startDate: date('start_date'),
    endDate: date('end_date'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_sprints_project').on(table.projectId)],
);

export const sprintsRelations = relations(sprints, ({ one }) => ({
  project: one(projects, {
    fields: [sprints.projectId],
    references: [projects.id],
  }),
}));
