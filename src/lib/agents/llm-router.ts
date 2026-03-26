import type { ToolAdapter } from './registry';
import { runClaudeAgent } from './claude-engine';
import { runGeminiAgent } from './gemini-engine';

export type LlmProvider = 'anthropic' | 'google';

export interface RunLlmAgentOptions {
  provider: LlmProvider;
  systemPrompt: string;
  userMessage: string;
  claudeTools?: Array<{ type: string; name: string }>;
  useGoogleSearch?: boolean;
  internalFunctions: string[];
  toolAdapter: ToolAdapter;
  workspaceEnv?: Record<string, string>;
  model?: string;
  maxIterations?: number;
  maxTokens?: number;
}

export function hasProviderApiKey(provider: LlmProvider): boolean {
  if (provider === 'google') return !!process.env.GEMINI_API_KEY;
  return !!process.env.ANTHROPIC_API_KEY;
}

export function resolveProviderFromConfig(
  provider: string | null | undefined,
): LlmProvider {
  return provider === 'google' ? 'google' : 'anthropic';
}

export async function runLlmAgent(opts: RunLlmAgentOptions): Promise<string> {
  if (opts.provider === 'google') {
    return runGeminiAgent({
      systemPrompt: opts.systemPrompt,
      userMessage: opts.userMessage,
      useGoogleSearch: opts.useGoogleSearch,
      internalFunctions: opts.internalFunctions,
      toolAdapter: opts.toolAdapter,
      model: opts.model,
      maxIterations: opts.maxIterations,
      maxTokens: opts.maxTokens,
    });
  }

  return runClaudeAgent({
    systemPrompt: opts.systemPrompt,
    userMessage: opts.userMessage,
    claudeTools: opts.claudeTools ?? [],
    internalFunctions: opts.internalFunctions,
    toolAdapter: opts.toolAdapter,
    workspaceEnv: opts.workspaceEnv,
    model: opts.model,
    maxIterations: opts.maxIterations,
    maxTokens: opts.maxTokens,
  });
}
