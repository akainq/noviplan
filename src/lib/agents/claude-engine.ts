import Anthropic from '@anthropic-ai/sdk';
import { dispatchToolCall } from './claude-tool-handlers';
import type { ToolAdapter } from './registry';
import {
  buildInternalToolDefs,
  executeInternalTool,
  isInternalToolName,
} from './internal-tool-runtime';

const MAX_ITERATIONS = 25;
const DEFAULT_MODEL = 'claude-sonnet-4-20250514';
const REQUEST_TIMEOUT_MS = 120_000;
const SDK_MAX_RETRIES = 3;
const APP_RETRY_ATTEMPTS = 2;
const APP_RETRY_BASE_DELAY_MS = 5_000;
const AGENT_LOOP_TIMEOUT_MS = 5 * 60 * 1000;

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');
    client = new Anthropic({
      apiKey,
      maxRetries: SDK_MAX_RETRIES,
      timeout: REQUEST_TIMEOUT_MS,
    });
  }
  return client;
}

async function callWithRetry(
  anthropic: Anthropic,
  params: Anthropic.MessageCreateParamsNonStreaming,
): Promise<Anthropic.Message> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await anthropic.messages.create(params);
    } catch (error) {
      const isRateLimit = error instanceof Anthropic.RateLimitError;
      const isOverloaded =
        error instanceof Anthropic.APIError && error.status === 529;

      if ((!isRateLimit && !isOverloaded) || attempt >= APP_RETRY_ATTEMPTS) {
        throw error;
      }

      let delayMs = APP_RETRY_BASE_DELAY_MS * Math.pow(2, attempt);

      if (isRateLimit && error.headers) {
        const retryAfter = error.headers.get('retry-after');
        if (retryAfter) {
          const seconds = parseFloat(retryAfter);
          if (!isNaN(seconds)) delayMs = Math.min(seconds * 1000, 60_000);
        }
      }

      console.warn(
        `[claude-engine] ${isRateLimit ? '429 Rate Limited' : '529 Overloaded'}, ` +
          `retry ${attempt + 1}/${APP_RETRY_ATTEMPTS} in ${delayMs}ms`,
      );

      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

export interface ClaudeAgentOptions {
  systemPrompt: string;
  userMessage: string;
  claudeTools: Array<{ type: string; name: string }>;
  internalFunctions: string[];
  toolAdapter: ToolAdapter;
  workspaceEnv?: Record<string, string>;
  model?: string;
  maxIterations?: number;
  maxTokens?: number;
}

export async function runClaudeAgent(opts: ClaudeAgentOptions): Promise<string> {
  const {
    systemPrompt,
    userMessage,
    claudeTools,
    internalFunctions,
    toolAdapter,
    workspaceEnv,
    model = DEFAULT_MODEL,
    maxIterations = MAX_ITERATIONS,
    maxTokens = 8192,
  } = opts;

  const anthropic = getClient();
  const startedAt = Date.now();

  const internalToolDefs = buildInternalToolDefs(internalFunctions);

  const allTools: Anthropic.Messages.ToolUnion[] = [
    ...(claudeTools as Anthropic.Messages.ToolUnion[]),
    ...internalToolDefs.map((t): Anthropic.Messages.Tool => ({
      name: t.name,
      description: t.description,
      input_schema: t.input_schema,
    })),
  ];

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: userMessage },
  ];

  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const elapsed = Date.now() - startedAt;
    if (elapsed > AGENT_LOOP_TIMEOUT_MS) {
      console.warn(
        `[claude-engine] Agent loop timeout after ${Math.round(elapsed / 1000)}s ` +
          `(${iteration} iterations, ${totalInputTokens}+${totalOutputTokens} tokens)`,
      );
      return '(agent reached time limit)';
    }

    const response = await callWithRetry(anthropic, {
      model,
      max_tokens: maxTokens,
      system: systemPrompt,
      tools: allTools,
      messages,
    });

    totalInputTokens += response.usage.input_tokens;
    totalOutputTokens += response.usage.output_tokens;

    console.log(
      `[claude-engine] iteration=${iteration} model=${model} ` +
        `in=${response.usage.input_tokens} out=${response.usage.output_tokens} ` +
        `cumulative_in=${totalInputTokens} cumulative_out=${totalOutputTokens} ` +
        `stop=${response.stop_reason}`,
    );

    if (response.stop_reason === 'end_turn' || response.stop_reason === 'max_tokens') {
      const textBlocks = response.content.filter(
        (b): b is Anthropic.TextBlock => b.type === 'text',
      );
      return textBlocks.map((b) => b.text).join('\n') || '(no output)';
    }

    if (response.stop_reason === 'tool_use') {
      messages.push({ role: 'assistant', content: response.content });

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        let result: string;
        try {
          if (isInternalToolName(block.name)) {
            result = await executeInternalTool(
              block.name,
              block.input as Record<string, unknown>,
              toolAdapter,
            );
          } else {
            result = await dispatchToolCall(
              block.name,
              block.input as Record<string, unknown>,
              { workspaceEnv },
            );
          }
        } catch (error) {
          result = `Error: ${error instanceof Error ? error.message : String(error)}`;
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: result,
        });
      }

      messages.push({ role: 'user', content: toolResults });
      continue;
    }

    const textBlocks = response.content.filter(
      (b): b is Anthropic.TextBlock => b.type === 'text',
    );
    return textBlocks.map((b) => b.text).join('\n') || '(no output)';
  }

  console.warn(
    `[claude-engine] Agent reached max iterations (${maxIterations}), ` +
      `${totalInputTokens}+${totalOutputTokens} tokens used`,
  );
  return '(agent reached maximum iteration limit)';
}
