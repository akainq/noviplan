import { relations } from 'drizzle-orm';
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { tasks } from './tasks';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

const authorTypeValues = ['human', 'agent'] as const;

export const comments = sqliteTable(
  'comments',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    authorId: text('author_id')
      .notNull()
      .references(() => users.id),
    authorType: text('author_type', { enum: authorTypeValues }).default('human'),
    content: text('content').notNull(),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [index('idx_comments_task').on(table.taskId)],
);

export const commentsRelations = relations(comments, ({ one }) => ({
  task: one(tasks, {
    fields: [comments.taskId],
    references: [tasks.id],
  }),
  author: one(users, {
    fields: [comments.authorId],
    references: [users.id],
  }),
}));
