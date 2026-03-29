import type { LlmProvider } from '@/lib/agents/llm-router';

export interface ProviderToolAdapterResult {
  claudeTools: Array<{ type: string; name: string }>;
  useGoogleSearch: boolean;
  warnings: string[];
}

export interface ProviderToolAdapter {
  provider: LlmProvider;
  resolve(requestedToolIds: string[]): ProviderToolAdapterResult;
}
