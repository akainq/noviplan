import type { LlmProvider } from './llm-router';
import { resolveProviderToolConfig } from './tool-adapters';

export interface ResolvedProviderTools {
  claudeTools: Array<{ type: string; name: string }>;
  useGoogleSearch: boolean;
  warnings: string[];
}

export function resolveProviderTools(
  provider: LlmProvider,
  functionIds: string[],
): ResolvedProviderTools {
  return resolveProviderToolConfig(provider, functionIds);
}
