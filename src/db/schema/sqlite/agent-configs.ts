import { relations } from 'drizzle-orm';
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { workspaces } from './workspaces';
import { sqliteTimestamp, sqliteUuid, sqliteBoolean } from './helpers';

const agentSourceTypeValues = ['builtin', 'github', 'acp'] as const;
const agentLlmProviderValues = ['anthropic', 'google'] as const;

export const agentConfigs = sqliteTable(
  'agent_configs',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    sourceType: text('source_type', { enum: agentSourceTypeValues }).notNull(),
    skillId: text('skill_id'),
    llmProvider: text('llm_provider', { enum: agentLlmProviderValues }).notNull().default('anthropic'),
    llmModel: text('llm_model'),
    systemPrompt: text('system_prompt'),
    functions: text('functions'),
    enabled: sqliteBoolean('enabled').notNull().default(true),
    githubRepo: text('github_repo'),
    githubBranch: text('github_branch'),
    githubPath: text('github_path'),
    acpEndpoint: text('acp_endpoint'),
    acpAgentName: text('acp_agent_name'),
    acpToken: text('acp_token'),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [
    index('idx_agent_configs_workspace').on(table.workspaceId),
  ],
);

export const agentConfigsRelations = relations(agentConfigs, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [agentConfigs.workspaceId],
    references: [workspaces.id],
  }),
}));
