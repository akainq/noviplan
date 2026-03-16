import { relations } from 'drizzle-orm';
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

export const mcpTokens = sqliteTable(
  'mcp_tokens',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    tokenPrefix: text('token_prefix').notNull(),
    tokenLast4: text('token_last4').notNull(),
    lastUsedAt: sqliteTimestamp('last_used_at'),
    revokedAt: sqliteTimestamp('revoked_at'),
    createdAt: sqliteTimestamp('created_at').notNull(),
  },
  (table) => [
    index('idx_mcp_tokens_user').on(table.userId),
    index('idx_mcp_tokens_user_revoked').on(table.userId, table.revokedAt),
  ],
);

export const mcpTokensRelations = relations(mcpTokens, ({ one }) => ({
  user: one(users, {
    fields: [mcpTokens.userId],
    references: [users.id],
  }),
}));
