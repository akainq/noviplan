import type { LlmProvider } from './llm-router';
import { buildClaudeToolsArray } from './claude-tool-defs';

export interface ResolvedProviderTools {
  claudeTools: Array<{ type: string; name: string }>;
  useGoogleSearch: boolean;
}

function shouldEnableGoogleSearch(functionIds: string[]): boolean {
  return functionIds.some(
    (id) =>
      id === 'gemini:google_search' ||
      id === 'claude:web_search' ||
      id === 'claude:web_fetch',
  );
}

export function resolveProviderTools(
  provider: LlmProvider,
  functionIds: string[],
): ResolvedProviderTools {
  if (provider === 'google') {
    return {
      claudeTools: [],
      useGoogleSearch: shouldEnableGoogleSearch(functionIds),
    };
  }

  return {
    claudeTools: buildClaudeToolsArray(functionIds),
    useGoogleSearch: false,
  };
}
