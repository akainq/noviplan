import { GoogleGenAI } from '@google/genai';
import type { ToolAdapter } from './registry';
import {
  buildInternalToolDefs,
  executeInternalTool,
  isInternalToolName,
} from './internal-tool-runtime';

const MAX_ITERATIONS = 25;
const DEFAULT_MODEL = 'gemini-3.1-pro';
const AGENT_LOOP_TIMEOUT_MS = 5 * 60 * 1000;

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

interface GeminiFunctionCall {
  id?: string;
  name: string;
  args?: Record<string, unknown>;
}

function extractFunctionCalls(response: unknown): GeminiFunctionCall[] {
  const candidate = response as {
    functionCalls?: unknown;
    candidates?: Array<{
      content?: { parts?: Array<{ functionCall?: GeminiFunctionCall }> };
    }>;
  };

  if (Array.isArray(candidate.functionCalls)) {
    return candidate.functionCalls.filter(
      (item): item is GeminiFunctionCall =>
        typeof item === 'object' &&
        item !== null &&
        'name' in item &&
        typeof (item as { name?: unknown }).name === 'string',
    );
  }

  const parts = candidate.candidates?.[0]?.content?.parts ?? [];
  const fromParts = parts
    .map((part) => part.functionCall)
    .filter((item): item is GeminiFunctionCall => !!item && typeof item.name === 'string');

  return fromParts;
}

function extractText(response: unknown): string {
  const candidate = response as {
    text?: unknown;
    candidates?: Array<{
      content?: { parts?: Array<{ text?: unknown }> };
    }>;
  };

  if (typeof candidate.text === 'string' && candidate.text.trim().length > 0) {
    return candidate.text;
  }

  const textFromParts = (candidate.candidates?.[0]?.content?.parts ?? [])
    .map((part) => (typeof part.text === 'string' ? part.text : ''))
    .filter(Boolean)
    .join('\n');

  return textFromParts || '(no output)';
}

export interface GeminiAgentOptions {
  systemPrompt: string;
  userMessage: string;
  useGoogleSearch?: boolean;
  internalFunctions: string[];
  toolAdapter: ToolAdapter;
  model?: string;
  maxIterations?: number;
  maxTokens?: number;
}

export async function runGeminiAgent(opts: GeminiAgentOptions): Promise<string> {
  const {
    systemPrompt,
    userMessage,
    useGoogleSearch = false,
    internalFunctions,
    toolAdapter,
    model = DEFAULT_MODEL,
    maxIterations = MAX_ITERATIONS,
    maxTokens = 8192,
  } = opts;

  const ai = getClient();
  const startedAt = Date.now();
  const internalToolDefs = buildInternalToolDefs(internalFunctions);

  const tools: Array<Record<string, unknown>> = [];
  if (useGoogleSearch) {
    tools.push({ googleSearch: {} });
  }
  if (internalToolDefs.length > 0) {
    tools.push({
      functionDeclarations: internalToolDefs.map((def) => ({
        name: def.name,
        description: def.description,
        parameters: def.input_schema,
      })),
    });
  }

  const contents: Array<Record<string, unknown>> = [
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const elapsed = Date.now() - startedAt;
    if (elapsed > AGENT_LOOP_TIMEOUT_MS) {
      console.warn(
        `[gemini-engine] Agent loop timeout after ${Math.round(elapsed / 1000)}s (${iteration} iterations)`,
      );
      return '(agent reached time limit)';
    }

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: systemPrompt,
        tools,
        maxOutputTokens: maxTokens,
      },
    });

    const functionCalls = extractFunctionCalls(response);
    if (functionCalls.length === 0) {
      return extractText(response);
    }

    const toolResponseParts: Array<Record<string, unknown>> = [];
    const functionCallParts: Array<Record<string, unknown>> = [];

    for (const call of functionCalls) {
      functionCallParts.push({ functionCall: call });

      let result: string;
      try {
        if (!isInternalToolName(call.name)) {
          result = `Error: unknown tool: ${call.name}`;
        } else {
          result = await executeInternalTool(call.name, call.args ?? {}, toolAdapter);
        }
      } catch (error) {
        result = `Error: ${error instanceof Error ? error.message : String(error)}`;
      }

      toolResponseParts.push({
        functionResponse: {
          id: call.id,
          name: call.name,
          response: {
            result,
          },
        },
      });
    }

    contents.push({
      role: 'model',
      parts: functionCallParts,
    });
    contents.push({
      role: 'user',
      parts: toolResponseParts,
    });
  }

  console.warn(`[gemini-engine] Agent reached max iterations (${maxIterations})`);
  return '(agent reached maximum iteration limit)';
}
