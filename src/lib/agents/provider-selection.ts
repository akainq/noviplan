import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { agentConfigs } from '@/db/schema';
import {
  hasProviderApiKey,
  resolveProviderFromConfig,
  type LlmProvider,
} from './llm-router';

export async function resolveWorkspaceLlmProvider(
  workspaceId: string,
): Promise<LlmProvider> {
  const configs = await db
    .select({
      llmProvider: agentConfigs.llmProvider,
    })
    .from(agentConfigs)
    .where(
      and(
        eq(agentConfigs.workspaceId, workspaceId),
        eq(agentConfigs.sourceType, 'builtin'),
        eq(agentConfigs.enabled, true),
      ),
    )
    .orderBy(asc(agentConfigs.createdAt));

  for (const config of configs) {
    const provider = resolveProviderFromConfig(config.llmProvider);
    if (hasProviderApiKey(provider)) {
      return provider;
    }
  }

  if (hasProviderApiKey('anthropic')) return 'anthropic';
  if (hasProviderApiKey('google')) return 'google';
  if (hasProviderApiKey('deepseek')) return 'deepseek';
  if (hasProviderApiKey('replicate')) return 'replicate';
  if (hasProviderApiKey('groq')) return 'groq';
  return 'anthropic';
}

export function hasAnyLlmApiKeyConfigured(): boolean {
  return (
    hasProviderApiKey('anthropic') ||
    hasProviderApiKey('google') ||
    hasProviderApiKey('deepseek') ||
    hasProviderApiKey('replicate') ||
    hasProviderApiKey('groq')
  );
}
