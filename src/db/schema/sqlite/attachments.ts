import { relations } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { tasks } from './tasks';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

export const attachments = sqliteTable(
  'attachments',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    uploaderId: text('uploader_id')
      .notNull()
      .references(() => users.id),
    fileName: text('file_name').notNull(),
    fileSize: integer('file_size').notNull(),
    mimeType: text('mime_type').notNull(),
    s3Key: text('s3_key').notNull(),
    createdAt: sqliteTimestamp('created_at').notNull(),
  },
  (table) => [index('idx_attachments_task').on(table.taskId)],
);

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  task: one(tasks, {
    fields: [attachments.taskId],
    references: [tasks.id],
  }),
  uploader: one(users, {
    fields: [attachments.uploaderId],
    references: [users.id],
  }),
}));
