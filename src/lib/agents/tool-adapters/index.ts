import type { LlmProvider } from '@/lib/agents/llm-router';
import { anthropicToolAdapter } from './anthropic-adapter';
import { googleToolAdapter } from './google-adapter';
import { replicateToolAdapter } from './replicate-adapter';
import { groqToolAdapter } from './groq-adapter';
import { deepseekToolAdapter } from './deepseek-adapter';
import type { ProviderToolAdapter, ProviderToolAdapterResult } from './types';

const ADAPTERS: Record<LlmProvider, ProviderToolAdapter> = {
  anthropic: anthropicToolAdapter,
  google: googleToolAdapter,
  replicate: replicateToolAdapter,
  groq: groqToolAdapter,
  deepseek: deepseekToolAdapter,
};

export function resolveProviderToolConfig(
  provider: LlmProvider,
  requestedToolIds: string[],
): ProviderToolAdapterResult {
  return ADAPTERS[provider].resolve(requestedToolIds);
}
