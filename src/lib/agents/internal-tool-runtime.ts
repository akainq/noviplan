import type { ToolAdapter } from './registry';

export interface InternalToolDef {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export function buildInternalToolDefs(enabledFunctions: string[]): InternalToolDef[] {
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

export function isInternalToolName(name: string): boolean {
  return INTERNAL_TOOL_NAMES.has(name);
}

export async function executeInternalTool(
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
