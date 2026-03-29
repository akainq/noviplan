import { relations } from 'drizzle-orm';
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

const workspaceRoleValues = ['owner', 'member'] as const;

export const workspaces = sqliteTable('workspaces', {
  id: sqliteUuid('id').primaryKey().notNull(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  ideaCounter: integer('idea_counter').notNull().default(0),
  createdAt: sqliteTimestamp('created_at').notNull(),
});

export const workspaceMembers = sqliteTable(
  'workspace_members',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role', { enum: workspaceRoleValues }).notNull().default('member'),
    joinedAt: sqliteTimestamp('joined_at').notNull(),
  },
  (table) => [uniqueIndex('workspace_members_unique').on(table.workspaceId, table.userId)],
);

export const workspacesRelations = relations(workspaces, ({ many }) => ({
  members: many(workspaceMembers),
}));

export const workspaceMembersRelations = relations(workspaceMembers, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceMembers.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [workspaceMembers.userId],
    references: [users.id],
  }),
}));
