const DEFAULT_MODEL = 'openai/gpt-oss-20b';
const REQUEST_TIMEOUT_MS = 120_000;
const APP_RETRY_ATTEMPTS = 2;
const APP_RETRY_BASE_DELAY_MS = 5_000;

interface GroqChatCompletionResult {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
}

export interface GroqAgentOptions {
  systemPrompt: string;
  userMessage: string;
  model?: string;
  maxTokens?: number;
  useGoogleSearch?: boolean;
  internalFunctions?: string[];
}

function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not set');
  }
  return apiKey;
}

function parseRetryDelayMs(retryAfterHeader: string | null, fallbackMs: number): number {
  if (!retryAfterHeader) return fallbackMs;
  const seconds = Number.parseFloat(retryAfterHeader);
  if (Number.isNaN(seconds) || seconds < 0) return fallbackMs;
  return Math.min(seconds * 1000, 60_000);
}

function extractOutputText(payload: GroqChatCompletionResult): string {
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === 'string' && content.trim().length > 0) {
    return content;
  }

  const textFromBlocks = (Array.isArray(content) ? content : [])
    .filter((item) => item.type === 'text' || item.type === 'output_text')
    .map((item) => item.text ?? '')
    .filter(Boolean)
    .join('\n');

  return textFromBlocks || '(no output)';
}

async function callGroqResponsesApi(
  apiKey: string,
  payload: Record<string, unknown>,
): Promise<GroqChatCompletionResult> {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (response.ok) {
        return (await response.json()) as GroqChatCompletionResult;
      }

      const body = await response.text();
      const isRetryable = response.status === 429 || response.status === 503 || response.status === 500;
      if (!isRetryable || attempt >= APP_RETRY_ATTEMPTS) {
        throw new Error(`Groq request failed: ${response.status} ${body}`);
      }

      const fallbackMs = APP_RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
      const delayMs = parseRetryDelayMs(response.headers.get('retry-after'), fallbackMs);
      console.warn(
        `[groq-engine] ${response.status} retry ${attempt + 1}/${APP_RETRY_ATTEMPTS} in ${delayMs}ms`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    } catch (error) {
      if (attempt >= APP_RETRY_ATTEMPTS) {
        throw error;
      }
      const delayMs = APP_RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
      console.warn(
        `[groq-engine] request error retry ${attempt + 1}/${APP_RETRY_ATTEMPTS} in ${delayMs}ms: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    } finally {
      clearTimeout(timeout);
    }
  }
}

function isGroqCompoundModel(model: string): boolean {
  return model.startsWith('groq/compound');
}

function isGptOssModel(model: string): boolean {
  return model.startsWith('openai/gpt-oss-');
}

export async function runGroqAgent(opts: GroqAgentOptions): Promise<string> {
  const {
    systemPrompt,
    userMessage,
    model = DEFAULT_MODEL,
    maxTokens = 4096,
    useGoogleSearch = false,
    internalFunctions = [],
  } = opts;

  if (internalFunctions.length > 0) {
    console.warn(
      '[groq-engine] Internal local tools are not wired for Groq provider yet; ignoring requested internal functions',
    );
  }

  const apiKey = getGroqApiKey();
  const payload: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
    max_tokens: maxTokens,
  };

  if (useGoogleSearch) {
    if (isGroqCompoundModel(model)) {
      payload.compound_custom = {
        tools: {
          enabled_tools: ['web_search', 'visit_website'],
        },
      };
    } else if (isGptOssModel(model)) {
      payload.tools = [{ type: 'browser_search' }];
    } else {
      console.warn(
        `[groq-engine] model "${model}" has unknown built-in tools support; falling back to browser_search`,
      );
      payload.tools = [{ type: 'browser_search' }];
    }
  }

  const response = await callGroqResponsesApi(apiKey, payload);

  return extractOutputText(response);
}
