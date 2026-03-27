import type { ProviderToolAdapter } from './types';

const GOOGLE_SEARCH_COMPATIBLE_TOOL_IDS = new Set([
  'gemini:google_search',
  'claude:web_search',
  'claude:web_fetch',
]);

function isInternalToolId(toolId: string): boolean {
  return !toolId.includes(':');
}

function isGoogleCompatibleToolId(toolId: string): boolean {
  return GOOGLE_SEARCH_COMPATIBLE_TOOL_IDS.has(toolId);
}

export const googleToolAdapter: ProviderToolAdapter = {
  provider: 'google',
  resolve(requestedToolIds) {
    const warnings = requestedToolIds
      .filter((toolId) => !isInternalToolId(toolId))
      .filter((toolId) => !isGoogleCompatibleToolId(toolId))
      .map((toolId) => `Tool "${toolId}" is not mapped for google provider yet`);

    return {
      claudeTools: [],
      useGoogleSearch: requestedToolIds.some(isGoogleCompatibleToolId),
      warnings,
    };
  },
};
