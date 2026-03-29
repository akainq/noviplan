import type { MessageKey } from '@/lib/i18n/messages';

export interface GoogleToolDef {
  id: string;
  i18nKey: MessageKey;
}

export const GOOGLE_TOOLS: GoogleToolDef[] = [
  {
    id: 'gemini:google_search',
    i18nKey: 'agents.googleTool.googleSearch',
  },
];

export const GOOGLE_TOOL_IDS = GOOGLE_TOOLS.map((t) => t.id);

export function isGoogleTool(funcId: string): boolean {
  return funcId.startsWith('gemini:');
}
