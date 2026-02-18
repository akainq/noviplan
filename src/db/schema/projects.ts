import { pgTable, uuid, varchar, text, timestamp, index, integer, uniqueIndex } from 'drizzle-orm/pg-core';
import { workspaces } from './workspaces';
import { relations } from 'drizzle-orm';

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    prefix: varchar('prefix', { length: 10 }).notNull().default('PRJ'),
    taskCounter: integer('task_counter').notNull().default(0),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_projects_workspace').on(table.workspaceId),
    uniqueIndex('idx_projects_workspace_prefix').on(table.workspaceId, table.prefix),
  ],
);

export const projectsRelations = relations(projects, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [projects.workspaceId],
    references: [workspaces.id],
  }),
}));
