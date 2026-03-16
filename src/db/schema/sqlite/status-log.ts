import { relations } from 'drizzle-orm';
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { tasks } from './tasks';
import { columns } from './columns';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

export const statusLog = sqliteTable(
  'status_log',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    fromColumnId: text('from_column_id').references(() => columns.id, { onDelete: 'set null' }),
    toColumnId: text('to_column_id')
      .notNull()
      .references(() => columns.id, { onDelete: 'cascade' }),
    fromColumnName: text('from_column_name'),
    toColumnName: text('to_column_name').notNull(),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: sqliteTimestamp('created_at').notNull(),
  },
  (table) => [index('idx_status_log_task').on(table.taskId)],
);

export const statusLogRelations = relations(statusLog, ({ one }) => ({
  task: one(tasks, {
    fields: [statusLog.taskId],
    references: [tasks.id],
  }),
  fromColumn: one(columns, {
    fields: [statusLog.fromColumnId],
    references: [columns.id],
    relationName: 'fromColumn',
  }),
  toColumn: one(columns, {
    fields: [statusLog.toColumnId],
    references: [columns.id],
    relationName: 'toColumn',
  }),
  user: one(users, {
    fields: [statusLog.userId],
    references: [users.id],
  }),
}));
