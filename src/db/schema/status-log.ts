import { pgTable, uuid, varchar, timestamp, integer, index } from 'drizzle-orm/pg-core';
import { tasks } from './tasks';
import { columns } from './columns';
import { users } from './users';
import { relations } from 'drizzle-orm';

export const statusLog = pgTable(
  'status_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    fromColumnId: uuid('from_column_id').references(() => columns.id, { onDelete: 'set null' }),
    toColumnId: uuid('to_column_id')
      .notNull()
      .references(() => columns.id, { onDelete: 'cascade' }),
    fromColumnName: varchar('from_column_name', { length: 100 }),
    toColumnName: varchar('to_column_name', { length: 100 }).notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_status_log_task').on(table.taskId),
  ],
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
