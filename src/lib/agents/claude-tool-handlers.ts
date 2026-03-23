import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';

const COMMAND_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_CHARS = 50_000;

function truncate(text: string, max = MAX_OUTPUT_CHARS): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + `\n\n... output truncated (${text.length} chars total) ...`;
}

export async function handleBash(input: {
  command?: string;
  restart?: boolean;
}): Promise<string> {
  if (input.restart) {
    return 'Bash session restarted.';
  }
  if (!input.command) {
    return 'Error: no command provided';
  }

  try {
    const result = execSync(input.command, {
      timeout: COMMAND_TIMEOUT_MS,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
      maxBuffer: 5 * 1024 * 1024,
    });
    return truncate(result);
  } catch (error: unknown) {
    const err = error as { stderr?: string; stdout?: string; message?: string };
    const output = [err.stdout, err.stderr].filter(Boolean).join('\n');
    return truncate(output || err.message || 'Command failed');
  }
}

export async function handleTextEditor(input: {
  command: 'view' | 'create' | 'str_replace' | 'insert';
  path: string;
  file_text?: string;
  old_str?: string;
  new_str?: string;
  insert_line?: number;
  view_range?: [number, number];
}): Promise<string> {
  const { command, path: filePath } = input;

  try {
    switch (command) {
      case 'view': {
        if (existsSync(filePath) && statSync(filePath).isDirectory()) {
          const entries = readdirSync(filePath);
          return entries.join('\n');
        }
        if (!existsSync(filePath)) {
          return `Error: file not found: ${filePath}`;
        }
        const content = readFileSync(filePath, 'utf-8');
        if (input.view_range) {
          const lines = content.split('\n');
          const [start, end] = input.view_range;
          return lines.slice(start - 1, end).map((l, i) => `${start + i}\t${l}`).join('\n');
        }
        return truncate(content);
      }
      case 'create': {
        if (!input.file_text) return 'Error: file_text required for create';
        const dir = dirname(filePath);
        if (!existsSync(dir)) {
          const { mkdirSync } = await import('fs');
          mkdirSync(dir, { recursive: true });
        }
        writeFileSync(filePath, input.file_text, 'utf-8');
        return `File created: ${filePath}`;
      }
      case 'str_replace': {
        if (input.old_str === undefined) return 'Error: old_str required for str_replace';
        if (!existsSync(filePath)) return `Error: file not found: ${filePath}`;
        const content = readFileSync(filePath, 'utf-8');
        const idx = content.indexOf(input.old_str);
        if (idx === -1) return 'Error: old_str not found in file';
        const updated = content.slice(0, idx) + (input.new_str ?? '') + content.slice(idx + input.old_str.length);
        writeFileSync(filePath, updated, 'utf-8');
        return 'File updated successfully.';
      }
      case 'insert': {
        if (input.insert_line === undefined) return 'Error: insert_line required for insert';
        if (!input.new_str) return 'Error: new_str required for insert';
        if (!existsSync(filePath)) return `Error: file not found: ${filePath}`;
        const lines = readFileSync(filePath, 'utf-8').split('\n');
        lines.splice(input.insert_line, 0, input.new_str);
        writeFileSync(filePath, lines.join('\n'), 'utf-8');
        return 'Text inserted successfully.';
      }
      default:
        return `Error: unknown command: ${command}`;
    }
  } catch (error) {
    return `Error: ${error instanceof Error ? error.message : String(error)}`;
  }
}

export async function handleWebSearch(input: {
  query: string;
}): Promise<string> {
  return `[web_search is handled natively by Claude API — no local handler needed]`;
}

export async function handleWebFetch(input: {
  url: string;
}): Promise<string> {
  return `[web_fetch is handled natively by Claude API — no local handler needed]`;
}

export async function handleCodeExecution(input: {
  code: string;
}): Promise<string> {
  return `[code_execution is handled natively by Claude API in a sandboxed environment]`;
}

export async function handleComputerUse(input: Record<string, unknown>): Promise<string> {
  return 'Error: computer_use tool requires a desktop environment and is not yet implemented server-side.';
}

export async function dispatchToolCall(
  toolName: string,
  toolInput: Record<string, unknown>,
): Promise<string> {
  switch (toolName) {
    case 'bash':
      return handleBash(toolInput as Parameters<typeof handleBash>[0]);
    case 'str_replace_based_edit_tool':
      return handleTextEditor(toolInput as Parameters<typeof handleTextEditor>[0]);
    case 'web_search':
      return handleWebSearch(toolInput as Parameters<typeof handleWebSearch>[0]);
    case 'web_fetch':
      return handleWebFetch(toolInput as Parameters<typeof handleWebFetch>[0]);
    case 'code_execution':
      return handleCodeExecution(toolInput as Parameters<typeof handleCodeExecution>[0]);
    case 'computer':
      return handleComputerUse(toolInput);
    default:
      return `Error: unknown tool: ${toolName}`;
  }
}
