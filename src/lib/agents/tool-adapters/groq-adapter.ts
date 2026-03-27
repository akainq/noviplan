import type { ProviderToolAdapter } from './types';

const GROQ_WEB_COMPATIBLE_TOOL_IDS = new Set([
  'gemini:google_search',
  'claude:web_search',
  'claude:web_fetch',
]);

function isInternalToolId(toolId: string): boolean {
  return !toolId.includes(':');
}

function isGroqCompatibleToolId(toolId: string): boolean {
  return GROQ_WEB_COMPATIBLE_TOOL_IDS.has(toolId);
}

export const groqToolAdapter: ProviderToolAdapter = {
  provider: 'groq',
  resolve(requestedToolIds) {
    const warnings = requestedToolIds
      .filter((toolId) => !isInternalToolId(toolId))
      .filter((toolId) => !isGroqCompatibleToolId(toolId))
      .map((toolId) => `Tool "${toolId}" is not mapped for groq provider yet`);

    return {
      claudeTools: [],
      // Reused as generic "enable web lookup tools" flag for non-Anthropic providers.
      useGoogleSearch: requestedToolIds.some(isGroqCompatibleToolId),
      warnings,
    };
  },
};
