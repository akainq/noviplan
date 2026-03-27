import { buildClaudeToolsArray } from '@/lib/agents/claude-tool-defs';
import type { ProviderToolAdapter } from './types';

function isInternalToolId(toolId: string): boolean {
  return !toolId.includes(':');
}

function isAnthropicToolId(toolId: string): boolean {
  return toolId.startsWith('claude:');
}

export const anthropicToolAdapter: ProviderToolAdapter = {
  provider: 'anthropic',
  resolve(requestedToolIds) {
    const claudeToolIds = requestedToolIds.filter(isAnthropicToolId);
    const warnings = requestedToolIds
      .filter((toolId) => !isInternalToolId(toolId))
      .filter((toolId) => !isAnthropicToolId(toolId))
      .map((toolId) => `Tool "${toolId}" is not supported by anthropic provider`);

    return {
      claudeTools: buildClaudeToolsArray(claudeToolIds),
      useGoogleSearch: false,
      warnings,
    };
  },
};
