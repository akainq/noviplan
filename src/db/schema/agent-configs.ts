import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { workspaces } from './workspaces';

export const agentSourceTypeEnum = pgEnum('agent_source_type', [
  'builtin',
  'github',
  'acp',
]);

export const agentLlmProviderEnum = pgEnum('agent_llm_provider', [
  'anthropic',
  'google',
]);

export const agentConfigs = pgTable(
  'agent_configs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    sourceType: agentSourceTypeEnum('source_type').notNull(),
    skillId: varchar('skill_id', { length: 100 }),
    llmProvider: agentLlmProviderEnum('llm_provider').notNull().default('anthropic'),
    llmModel: varchar('llm_model', { length: 120 }),
    systemPrompt: text('system_prompt'),
    functions: jsonb('functions').$type<string[]>(),
    enabled: boolean('enabled').notNull().default(true),
    githubRepo: varchar('github_repo', { length: 500 }),
    githubBranch: varchar('github_branch', { length: 100 }),
    githubPath: varchar('github_path', { length: 500 }),
    acpEndpoint: varchar('acp_endpoint', { length: 1000 }),
    acpAgentName: varchar('acp_agent_name', { length: 100 }),
    acpToken: text('acp_token'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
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
