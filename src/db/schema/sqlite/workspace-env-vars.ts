import { relations } from 'drizzle-orm';
import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { workspaces } from './workspaces';
import { sqliteTimestamp, sqliteUuid } from './helpers';

export const workspaceEnvVars = sqliteTable(
  'workspace_env_vars',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    value: text('value').notNull(),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [
    index('idx_workspace_env_vars_workspace').on(table.workspaceId),
    uniqueIndex('workspace_env_vars_workspace_key_unique').on(table.workspaceId, table.key),
  ],
);

export const workspaceEnvVarsRelations = relations(workspaceEnvVars, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceEnvVars.workspaceId],
    references: [workspaces.id],
  }),
}));
