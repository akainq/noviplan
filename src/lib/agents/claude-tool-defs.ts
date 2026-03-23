import type { MessageKey } from '@/lib/i18n/messages';

export interface ClaudeToolDef {
  id: string;
  apiType: string;
  apiName: string;
  i18nKey: MessageKey;
  beta?: boolean;
}

export const CLAUDE_TOOLS: ClaudeToolDef[] = [
  {
    id: 'claude:bash',
    apiType: 'bash_20250124',
    apiName: 'bash',
    i18nKey: 'agents.claudeTool.bash',
  },
  {
    id: 'claude:text_editor',
    apiType: 'text_editor_20250728',
    apiName: 'str_replace_based_edit_tool',
    i18nKey: 'agents.claudeTool.textEditor',
  },
  {
    id: 'claude:computer_use',
    apiType: 'computer_20251124',
    apiName: 'computer',
    i18nKey: 'agents.claudeTool.computerUse',
    beta: true,
  },
  {
    id: 'claude:code_execution',
    apiType: 'code_execution_20250825',
    apiName: 'code_execution',
    i18nKey: 'agents.claudeTool.codeExecution',
  },
  {
    id: 'claude:web_search',
    apiType: 'web_search_20250305',
    apiName: 'web_search',
    i18nKey: 'agents.claudeTool.webSearch',
  },
  {
    id: 'claude:web_fetch',
    apiType: 'web_fetch_20250305',
    apiName: 'web_fetch',
    i18nKey: 'agents.claudeTool.webFetch',
  },
];

export const CLAUDE_TOOL_IDS = CLAUDE_TOOLS.map((t) => t.id);

export function isClaudeTool(funcId: string): boolean {
  return funcId.startsWith('claude:');
}

export function getClaudeToolDef(funcId: string): ClaudeToolDef | undefined {
  return CLAUDE_TOOLS.find((t) => t.id === funcId);
}

export function buildClaudeToolsArray(
  enabledFuncIds: string[],
): Array<{ type: string; name: string }> {
  return enabledFuncIds
    .filter(isClaudeTool)
    .map((id) => {
      const def = getClaudeToolDef(id);
      if (!def) return null;
      return { type: def.apiType, name: def.apiName };
    })
    .filter(Boolean) as Array<{ type: string; name: string }>;
}
