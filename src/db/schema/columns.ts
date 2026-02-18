import { pgTable, uuid, varchar, integer, index } from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { relations } from 'drizzle-orm';

export const columnTypeEnum = pgEnum('column_type', ['todo', 'in_progress', 'done']);

export const columns = pgTable(
  'columns',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 100 }).notNull(),
    color: varchar('color', { length: 7 }),
    columnType: columnTypeEnum('column_type').notNull().default('todo'),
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
