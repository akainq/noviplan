import { relations } from 'drizzle-orm';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { workspaces } from './workspaces';
import { users } from './users';
import { sqliteBoolean, sqliteTimestamp, sqliteUuid } from './helpers';

export const workspaceInvites = sqliteTable('workspace_invites', {
  id: sqliteUuid('id').primaryKey().notNull(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  createdBy: text('created_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: sqliteTimestamp('expires_at').notNull(),
  singleUse: sqliteBoolean('single_use').notNull().default(false),
  usedAt: integer('used_at', { mode: 'timestamp_ms' }),
  usedBy: text('used_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: sqliteTimestamp('created_at').notNull(),
});

export const workspaceInvitesRelations = relations(workspaceInvites, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceInvites.workspaceId],
    references: [workspaces.id],
  }),
  creator: one(users, {
    fields: [workspaceInvites.createdBy],
    references: [users.id],
    relationName: 'creator',
  }),
}));
