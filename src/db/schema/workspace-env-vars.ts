import { relations } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { workspaces } from './workspaces';

export const workspaceEnvVars = pgTable(
  'workspace_env_vars',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    value: text('value').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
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
