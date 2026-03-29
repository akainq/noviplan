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
    expect(resolved.warnings).toEqual([]);
  });

  it('maps search tools to google grounding for google provider', () => {
    const resolved = resolveProviderTools('google', [
      'listProjects',
      'claude:web_search',
    ]);

    expect(resolved.claudeTools).toEqual([]);
    expect(resolved.useGoogleSearch).toBe(true);
    expect(resolved.warnings).toEqual([]);
  });

  it('does not enable google search when no compatible tool requested', () => {
    const resolved = resolveProviderTools('google', ['listProjects']);
    expect(resolved.useGoogleSearch).toBe(false);
    expect(resolved.warnings).toEqual([]);
  });

  it('emits warnings for unsupported provider tools', () => {
    const resolved = resolveProviderTools('google', [
      'gemini:google_search',
      'claude:bash',
    ]);

    expect(resolved.useGoogleSearch).toBe(true);
    expect(resolved.warnings).toEqual([
      'Tool "claude:bash" is not mapped for google provider yet',
    ]);
  });

  it('warns and disables tool routing for replicate provider', () => {
    const resolved = resolveProviderTools('replicate', [
      'logical:market_data',
      'claude:web_search',
      'listProjects',
    ]);

    expect(resolved.claudeTools).toEqual([]);
    expect(resolved.useGoogleSearch).toBe(false);
    expect(resolved.warnings).toEqual([
      'Tool "logical:market_data" is not mapped for replicate provider yet',
      'Tool "claude:web_search" is not mapped for replicate provider yet',
    ]);
  });

  it('maps web tools to groq built-in tools mode', () => {
    const resolved = resolveProviderTools('groq', [
      'logical:market_data',
      'claude:web_search',
      'listProjects',
    ]);

    expect(resolved.claudeTools).toEqual([]);
    expect(resolved.useGoogleSearch).toBe(true);
    expect(resolved.warnings).toEqual([
      'Tool "logical:market_data" is not mapped for groq provider yet',
    ]);
  });

  it('keeps deepseek provider tool routing explicit with warnings', () => {
    const resolved = resolveProviderTools('deepseek', [
      'logical:market_data',
      'claude:web_search',
      'listProjects',
    ]);

    expect(resolved.claudeTools).toEqual([]);
    expect(resolved.useGoogleSearch).toBe(false);
    expect(resolved.warnings).toEqual([
      'Tool "logical:market_data" is not mapped for deepseek provider yet',
      'Tool "claude:web_search" is not mapped for deepseek provider yet',
    ]);
  });
});
