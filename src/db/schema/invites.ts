import { pgTable, uuid, varchar, timestamp, boolean } from 'drizzle-orm/pg-core';
import { workspaces } from './workspaces';
import { users } from './users';
import { relations } from 'drizzle-orm';

export const workspaceInvites = pgTable('workspace_invites', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  createdBy: uuid('created_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  token: varchar('token', { length: 64 }).notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  singleUse: boolean('single_use').notNull().default(false),
  usedAt: timestamp('used_at'),
  usedBy: uuid('used_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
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
