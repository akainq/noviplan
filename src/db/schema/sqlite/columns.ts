import { relations } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';
import { sqliteUuid } from './helpers';

const columnTypeValues = ['todo', 'in_progress', 'done'] as const;

export const columns = sqliteTable(
  'columns',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color'),
    columnType: text('column_type', { enum: columnTypeValues }).notNull().default('todo'),
    position: integer('position').notNull(),
  },
  (table) => [index('idx_columns_project').on(table.projectId)],
);

export const columnsRelations = relations(columns, ({ one }) => ({
  project: one(projects, {
    fields: [columns.projectId],
    references: [projects.id],
  }),
}));
