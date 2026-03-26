import { describe, expect, it } from 'vitest';
import { resolveProviderTools } from './tool-resolver';

describe('tool resolver', () => {
  it('resolves Claude tools for anthropic provider', () => {
    const resolved = resolveProviderTools('anthropic', [
      'listProjects',
      'claude:web_search',
      'claude:web_fetch',
    ]);

    expect(resolved.useGoogleSearch).toBe(false);
    expect(resolved.claudeTools.length).toBe(2);
  });

  it('maps search tools to google grounding for google provider', () => {
    const resolved = resolveProviderTools('google', [
      'listProjects',
      'claude:web_search',
    ]);

    expect(resolved.claudeTools).toEqual([]);
    expect(resolved.useGoogleSearch).toBe(true);
  });

  it('does not enable google search when no compatible tool requested', () => {
    const resolved = resolveProviderTools('google', ['listProjects']);
    expect(resolved.useGoogleSearch).toBe(false);
  });
});
