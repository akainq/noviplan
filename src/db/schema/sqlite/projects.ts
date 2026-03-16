import { relations } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { workspaces } from './workspaces';
import { sqliteTimestamp, sqliteUuid } from './helpers';

export const projects = sqliteTable(
  'projects',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    prefix: text('prefix').notNull().default('PRJ'),
    taskCounter: integer('task_counter').notNull().default(0),
    description: text('description'),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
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
