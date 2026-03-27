import type { LlmProvider } from '@/lib/agents/llm-router';
import { anthropicToolAdapter } from './anthropic-adapter';
import { googleToolAdapter } from './google-adapter';
import type { ProviderToolAdapter, ProviderToolAdapterResult } from './types';

const ADAPTERS: Record<LlmProvider, ProviderToolAdapter> = {
  anthropic: anthropicToolAdapter,
  google: googleToolAdapter,
};

export function resolveProviderToolConfig(
  provider: LlmProvider,
  requestedToolIds: string[],
): ProviderToolAdapterResult {
  return ADAPTERS[provider].resolve(requestedToolIds);
}
