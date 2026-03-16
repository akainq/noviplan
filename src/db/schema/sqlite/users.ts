import { relations } from 'drizzle-orm';
import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sqliteTimestamp, sqliteUuid } from './helpers';

export const users = sqliteTable('users', {
  id: sqliteUuid('id').primaryKey().notNull(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  avatarUrl: text('avatar_url'),
  createdAt: sqliteTimestamp('created_at').notNull(),
});

export const usersRelations = relations(users, () => ({}));
