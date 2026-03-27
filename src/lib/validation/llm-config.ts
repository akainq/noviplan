import { hasProviderApiKey, type LlmProvider } from '@/lib/agents/llm-router';
import { resolveWorkspaceLlmProvider } from '@/lib/agents/provider-selection';

export const VALIDATION_GEMINI_MODEL = 'gemini-3.1-flash-lite-preview';

export interface ValidationLlmConfig {
  provider: LlmProvider;
  model?: string;
}

export async function resolveValidationLlmConfig(
  workspaceId: string,
): Promise<ValidationLlmConfig> {
  if (hasProviderApiKey('google')) {
    return {
      provider: 'google',
      model: VALIDATION_GEMINI_MODEL,
    };
  }

  const provider = await resolveWorkspaceLlmProvider(workspaceId);
  return { provider };
}
