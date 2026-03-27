import type { ProviderToolAdapter } from './types';

function isInternalToolId(toolId: string): boolean {
  return !toolId.includes(':');
}

export const deepseekToolAdapter: ProviderToolAdapter = {
  provider: 'deepseek',
  resolve(requestedToolIds) {
    const warnings = requestedToolIds
      .filter((toolId) => !isInternalToolId(toolId))
      .map((toolId) => `Tool "${toolId}" is not mapped for deepseek provider yet`);

    return {
      claudeTools: [],
      useGoogleSearch: false,
      warnings,
    };
  },
};
