import { dispatchToolCall } from './claude-tool-handlers';
import type { ToolAdapter } from './registry';
import {
  buildInternalToolDefs,
  executeInternalTool,
  isInternalToolName,
} from './internal-tool-runtime';

const DEFAULT_MODEL = 'deepseek-reasoner';
const MAX_ITERATIONS = 25;
const REQUEST_TIMEOUT_MS = 120_000;
const APP_RETRY_ATTEMPTS = 2;
const APP_RETRY_BASE_DELAY_MS = 5_000;
const AGENT_LOOP_TIMEOUT_MS = 5 * 60 * 1000;

interface DeepSeekToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content?: string;
  reasoning_content?: string | null;
  tool_calls?: DeepSeekToolCall[];
  tool_call_id?: string;
}

interface DeepSeekResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
      reasoning_content?: string | null;
      tool_calls?: DeepSeekToolCall[] | null;
    };
    finish_reason?: string | null;
  }>;
}

interface OpenAiFunctionTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

export interface DeepSeekAgentOptions {
  systemPrompt: string;
  userMessage: string;
  claudeTools: Array<{ type: string; name: string }>;
  internalFunctions: string[];
  toolAdapter: ToolAdapter;
  workspaceEnv?: Record<string, string>;
  model?: string;
  maxIterations?: number;
  maxTokens?: number;
  useGoogleSearch?: boolean;
}

function getDeepSeekApiKey(): string {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error('DEEPSEEK_API_KEY is not set');
  }
  return apiKey;
}

function getDeepSeekBaseUrl(): string {
  return (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
}

function parseRetryDelayMs(retryAfterHeader: string | null, fallbackMs: number): number {
  if (!retryAfterHeader) return fallbackMs;
  const seconds = Number.parseFloat(retryAfterHeader);
  if (Number.isNaN(seconds) || seconds < 0) return fallbackMs;
  return Math.min(seconds * 1000, 60_000);
}

function parseFunctionArguments(rawArguments: string): Record<string, unknown> {
  if (!rawArguments || rawArguments.trim().length === 0) return {};
  try {
    const parsed = JSON.parse(rawArguments);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

function mapClaudeToolToOpenAiTool(toolName: string): OpenAiFunctionTool | null {
  if (toolName === 'web_search') {
    return {
      type: 'function',
      function: {
        name: 'web_search',
        description: 'Search the web for relevant information.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query.' },
          },
          required: ['query'],
        },
      },
    };
  }

  if (toolName === 'web_fetch') {
    return {
      type: 'function',
      function: {
        name: 'web_fetch',
        description: 'Fetch and summarize content from a URL.',
        parameters: {
          type: 'object',
          properties: {
            url: { type: 'string', description: 'Public URL to fetch.' },
          },
          required: ['url'],
        },
      },
    };
  }

  if (toolName === 'bash') {
    return {
      type: 'function',
      function: {
        name: 'bash',
        description: 'Execute a shell command in a constrained workspace.',
        parameters: {
          type: 'object',
          properties: {
            command: { type: 'string', description: 'Shell command to execute.' },
            restart: { type: 'boolean', description: 'Restart shell session.' },
          },
        },
      },
    };
  }

  if (toolName === 'str_replace_based_edit_tool') {
    return {
      type: 'function',
      function: {
        name: 'str_replace_based_edit_tool',
        description: 'View/create/replace/insert text in files in workspace.',
        parameters: {
          type: 'object',
          properties: {
            command: {
              type: 'string',
              enum: ['view', 'create', 'str_replace', 'insert'],
              description: 'Editor operation.',
            },
            path: { type: 'string', description: 'File path relative to workspace.' },
            file_text: { type: 'string', description: 'Content for create operation.' },
            old_str: { type: 'string', description: 'Text to replace for str_replace.' },
            new_str: { type: 'string', description: 'Replacement text for str_replace/insert.' },
            insert_line: { type: 'number', description: '0-based line index for insert.' },
            view_range: {
              type: 'array',
              items: { type: 'number' },
              description: 'Optional [start, end] range for view.',
            },
          },
          required: ['command', 'path'],
        },
      },
    };
  }

  if (toolName === 'code_execution') {
    return {
      type: 'function',
      function: {
        name: 'code_execution',
        description: 'Execute a code snippet in a sandboxed environment.',
        parameters: {
          type: 'object',
          properties: {
            code: { type: 'string', description: 'Code to execute.' },
          },
          required: ['code'],
        },
      },
    };
  }

  return null;
}

function buildTools(
  claudeTools: Array<{ type: string; name: string }>,
  internalFunctions: string[],
): OpenAiFunctionTool[] {
  const internalToolDefs = buildInternalToolDefs(internalFunctions);
  const mappedClaudeTools = claudeTools
    .map((tool) => mapClaudeToolToOpenAiTool(tool.name))
    .filter((tool): tool is OpenAiFunctionTool => tool !== null);

  const mappedInternalTools: OpenAiFunctionTool[] = internalToolDefs.map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.input_schema,
    },
  }));

  const byName = new Map<string, OpenAiFunctionTool>();
  for (const tool of [...mappedClaudeTools, ...mappedInternalTools]) {
    byName.set(tool.function.name, tool);
  }
  return [...byName.values()];
}

async function callDeepSeekApi(
  apiKey: string,
  baseUrl: string,
  payload: Record<string, unknown>,
): Promise<DeepSeekResponse> {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (response.ok) {
        return (await response.json()) as DeepSeekResponse;
      }

      const body = await response.text();
      const isRetryable =
        response.status === 429 ||
        response.status === 500 ||
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504;
      if (!isRetryable || attempt >= APP_RETRY_ATTEMPTS) {
        throw new Error(`DeepSeek request failed: ${response.status} ${body}`);
      }

      const fallbackMs = APP_RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
      const delayMs = parseRetryDelayMs(response.headers.get('retry-after'), fallbackMs);
      console.warn(
        `[deepseek-engine] ${response.status} retry ${attempt + 1}/${APP_RETRY_ATTEMPTS} in ${delayMs}ms`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    } catch (error) {
      if (attempt >= APP_RETRY_ATTEMPTS) {
        throw error;
      }
      const delayMs = APP_RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
      console.warn(
        `[deepseek-engine] request error retry ${attempt + 1}/${APP_RETRY_ATTEMPTS} in ${delayMs}ms: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    } finally {
      clearTimeout(timeout);
    }
  }
}

export async function runDeepSeekAgent(opts: DeepSeekAgentOptions): Promise<string> {
  const {
    systemPrompt,
    userMessage,
    claudeTools,
    internalFunctions,
    toolAdapter,
    workspaceEnv,
    model = DEFAULT_MODEL,
    maxIterations = MAX_ITERATIONS,
    maxTokens = 4096,
    useGoogleSearch = false,
  } = opts;

  if (useGoogleSearch) {
    console.warn(
      '[deepseek-engine] Built-in google grounding is not available for deepseek provider; relying on configured tools only',
    );
  }

  const apiKey = getDeepSeekApiKey();
  const baseUrl = getDeepSeekBaseUrl();
  const tools = buildTools(claudeTools, internalFunctions);
  const startedAt = Date.now();

  const messages: DeepSeekMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage },
  ];

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const elapsed = Date.now() - startedAt;
    if (elapsed > AGENT_LOOP_TIMEOUT_MS) {
      console.warn(
        `[deepseek-engine] Agent loop timeout after ${Math.round(elapsed / 1000)}s (${iteration} iterations)`,
      );
      return '(agent reached time limit)';
    }

    const payload: Record<string, unknown> = {
      model,
      messages,
      max_tokens: maxTokens,
      thinking: { type: 'enabled' },
    };

    if (tools.length > 0) {
      payload.tools = tools;
      payload.tool_choice = 'auto';
    }

    const response = await callDeepSeekApi(apiKey, baseUrl, payload);
    const choice = response.choices?.[0];
    const message = choice?.message;
    const content = message?.content ?? '';
    const reasoningContent = message?.reasoning_content ?? null;
    const toolCalls = message?.tool_calls ?? null;

    if (!toolCalls || toolCalls.length === 0) {
      if (typeof content === 'string' && content.trim().length > 0) {
        return content;
      }
      return '(no output)';
    }

    messages.push({
      role: 'assistant',
      content: typeof content === 'string' ? content : '',
      reasoning_content: reasoningContent,
      tool_calls: toolCalls,
    });

    for (const toolCall of toolCalls) {
      const toolName = toolCall.function?.name ?? '';
      const toolInput = parseFunctionArguments(toolCall.function?.arguments ?? '{}');

      let result: string;
      try {
        if (isInternalToolName(toolName)) {
          result = await executeInternalTool(toolName, toolInput, toolAdapter);
        } else {
          result = await dispatchToolCall(toolName, toolInput, { workspaceEnv });
        }
      } catch (error) {
        result = `Error: ${error instanceof Error ? error.message : String(error)}`;
      }

      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: result,
      });
    }
  }

  console.warn(`[deepseek-engine] Agent reached max iterations (${maxIterations})`);
  return '(agent reached maximum iteration limit)';
}
