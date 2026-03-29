import type { ToolAdapter } from './registry';
import { runClaudeAgent } from './claude-engine';
import { runGeminiAgent } from './gemini-engine';
import { runReplicateAgent } from './replicate-engine';
import { runGroqAgent } from './groq-engine';
import { runDeepSeekAgent } from './deepseek-engine';

export type LlmProvider = 'anthropic' | 'google' | 'replicate' | 'groq' | 'deepseek';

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
  if (provider === 'replicate') {
    return !!(process.env.REPLICATE_API_TOKEN ?? process.env.REPLICATE_API_KEY);
  }
  if (provider === 'groq') return !!process.env.GROQ_API_KEY;
  if (provider === 'deepseek') return !!process.env.DEEPSEEK_API_KEY;
  if (provider === 'google') return !!process.env.GEMINI_API_KEY;
  return !!process.env.ANTHROPIC_API_KEY;
}

export function resolveProviderFromConfig(
  provider: string | null | undefined,
): LlmProvider {
  if (provider === 'replicate') return 'replicate';
  if (provider === 'groq') return 'groq';
  if (provider === 'deepseek') return 'deepseek';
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
  if (opts.provider === 'replicate') {
    return runReplicateAgent({
      systemPrompt: opts.systemPrompt,
      userMessage: opts.userMessage,
      model: opts.model,
      maxTokens: opts.maxTokens,
      useGoogleSearch: opts.useGoogleSearch,
      internalFunctions: opts.internalFunctions,
    });
  }
  if (opts.provider === 'groq') {
    return runGroqAgent({
      systemPrompt: opts.systemPrompt,
      userMessage: opts.userMessage,
      model: opts.model,
      maxTokens: opts.maxTokens,
      useGoogleSearch: opts.useGoogleSearch,
      internalFunctions: opts.internalFunctions,
    });
  }
  if (opts.provider === 'deepseek') {
    return runDeepSeekAgent({
      systemPrompt: opts.systemPrompt,
      userMessage: opts.userMessage,
      claudeTools: opts.claudeTools ?? [],
      useGoogleSearch: opts.useGoogleSearch,
      internalFunctions: opts.internalFunctions,
      toolAdapter: opts.toolAdapter,
      workspaceEnv: opts.workspaceEnv,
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
