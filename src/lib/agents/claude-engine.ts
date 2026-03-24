import Anthropic from '@anthropic-ai/sdk';
import { dispatchToolCall } from './claude-tool-handlers';
import type { ToolAdapter } from './registry';

const MAX_ITERATIONS = 25;
const DEFAULT_MODEL = 'claude-sonnet-4-20250514';

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');
    client = new Anthropic({ apiKey });
  }
  return client;
}

interface InternalToolDef {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

function buildInternalToolDefs(enabledFunctions: string[]): InternalToolDef[] {
  const defs: InternalToolDef[] = [];

  if (enabledFunctions.includes('listProjects')) {
    defs.push({
      name: 'listProjects',
      description: 'List all projects in the workspace. Returns array of {id, name, prefix}.',
      input_schema: { type: 'object', properties: {} },
    });
  }
  if (enabledFunctions.includes('listIdeaTasks')) {
    defs.push({
      name: 'listIdeaTasks',
      description: 'List all tasks for the current idea. Returns array of {id, title, status, executorType}.',
      input_schema: { type: 'object', properties: {} },
    });
  }
  if (enabledFunctions.includes('listIdeaArtifacts')) {
    defs.push({
      name: 'listIdeaArtifacts',
      description: 'List all artifacts for the current idea. Returns array of {id, title, content, artifactType}.',
      input_schema: { type: 'object', properties: {} },
    });
  }
  if (enabledFunctions.includes('createIdeaArtifact')) {
    defs.push({
      name: 'createIdeaArtifact',
      description: 'Create a new artifact for the current idea.',
      input_schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Artifact title' },
          content: { type: 'string', description: 'Artifact content (markdown)' },
          artifactType: {
            type: 'string',
            enum: ['research', 'document', 'analysis', 'brief', 'other'],
            description: 'Type of artifact',
          },
        },
        required: ['title', 'content', 'artifactType'],
      },
    });
  }
  if (enabledFunctions.includes('updateIdeaArtifact')) {
    defs.push({
      name: 'updateIdeaArtifact',
      description: 'Update an existing artifact content (and optionally title). Use this when revising an artifact based on feedback.',
      input_schema: {
        type: 'object',
        properties: {
          artifactId: { type: 'string', description: 'ID of the artifact to update' },
          title: { type: 'string', description: 'New title (optional, keeps existing if omitted)' },
          content: { type: 'string', description: 'Revised artifact content (markdown)' },
        },
        required: ['artifactId', 'content'],
      },
    });
  }
  if (enabledFunctions.includes('addIdeaComment')) {
    defs.push({
      name: 'addIdeaComment',
      description: 'Add a comment to the current idea.',
      input_schema: {
        type: 'object',
        properties: {
          content: { type: 'string', description: 'Comment text' },
        },
        required: ['content'],
      },
    });
  }

  return defs;
}

const INTERNAL_TOOL_NAMES = new Set([
  'listProjects',
  'listIdeaTasks',
  'listIdeaArtifacts',
  'createIdeaArtifact',
  'updateIdeaArtifact',
  'addIdeaComment',
]);

async function executeInternalTool(
  name: string,
  input: Record<string, unknown>,
  tools: ToolAdapter,
): Promise<string> {
  switch (name) {
    case 'listProjects':
      return JSON.stringify(await tools.listProjects());
    case 'listIdeaTasks':
      return JSON.stringify(await tools.listIdeaTasks());
    case 'listIdeaArtifacts':
      return JSON.stringify(await tools.listIdeaArtifacts());
    case 'createIdeaArtifact': {
      const result = await tools.createIdeaArtifact(
        input as { title: string; content: string; artifactType: 'research' | 'document' | 'analysis' | 'brief' | 'other' },
      );
      return JSON.stringify(result);
    }
    case 'updateIdeaArtifact': {
      const result = await tools.updateIdeaArtifact(
        input.artifactId as string,
        { title: input.title as string | undefined, content: input.content as string },
      );
      return JSON.stringify(result);
    }
    case 'addIdeaComment':
      return JSON.stringify(await tools.addIdeaComment(input.content as string));
    default:
      return `Error: unknown internal tool: ${name}`;
  }
}

export interface ClaudeAgentOptions {
  systemPrompt: string;
  userMessage: string;
  claudeTools: Array<{ type: string; name: string }>;
  internalFunctions: string[];
  toolAdapter: ToolAdapter;
  model?: string;
  maxIterations?: number;
}

export async function runClaudeAgent(opts: ClaudeAgentOptions): Promise<string> {
  const {
    systemPrompt,
    userMessage,
    claudeTools,
    internalFunctions,
    toolAdapter,
    model = DEFAULT_MODEL,
    maxIterations = MAX_ITERATIONS,
  } = opts;

  const anthropic = getClient();

  const internalToolDefs = buildInternalToolDefs(internalFunctions);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allTools: any[] = [
    ...claudeTools.map((t) => ({ type: t.type, name: t.name })),
    ...internalToolDefs.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.input_schema,
    })),
  ];

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: userMessage },
  ];

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const response = await anthropic.messages.create({
      model,
      max_tokens: 8192,
      system: systemPrompt,
      tools: allTools,
      messages,
    });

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
          if (INTERNAL_TOOL_NAMES.has(block.name)) {
            result = await executeInternalTool(
              block.name,
              block.input as Record<string, unknown>,
              toolAdapter,
            );
          } else {
            result = await dispatchToolCall(
              block.name,
              block.input as Record<string, unknown>,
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

  return '(agent reached maximum iteration limit)';
}
