import { describe, expect, it } from 'vitest';
import { STEP_DEFINITIONS, getStepDefinition } from './step-definitions';
import {
  buildExternalSourcesGuidance,
  resolveStepClaudeToolIds,
} from './tool-mapping';

describe('validation tool mapping', () => {
  it('keeps role-based tool config for every validation step', () => {
    for (const step of STEP_DEFINITIONS) {
      const executorTools = resolveStepClaudeToolIds(step, 'executor');
      const criticTools = resolveStepClaudeToolIds(step, 'critic');

      expect(executorTools.length).toBeGreaterThan(0);
      expect(criticTools.length).toBeGreaterThan(0);
      expect(executorTools.every((id) => id.startsWith('claude:'))).toBe(true);
      expect(criticTools.every((id) => id.startsWith('claude:'))).toBe(true);
    }
  });

  it('enables selective critic tool access by step', () => {
    const step2 = getStepDefinition(2);
    const step3 = getStepDefinition(3);
    const step6 = getStepDefinition(6);

    expect(step2).toBeDefined();
    expect(step3).toBeDefined();
    expect(step6).toBeDefined();

    expect(resolveStepClaudeToolIds(step2!, 'critic')).toEqual(['claude:web_search']);
    expect(resolveStepClaudeToolIds(step3!, 'critic')).toEqual([
      'claude:web_search',
      'claude:web_fetch',
    ]);
    expect(resolveStepClaudeToolIds(step6!, 'critic')).toEqual(['claude:web_search']);
  });

  it('builds external source guidance from hints', () => {
    const step7 = getStepDefinition(7);
    expect(step7).toBeDefined();

    const guidance = buildExternalSourcesGuidance(step7!);

    expect(guidance).toContain('Google Patents');
    expect(guidance).toContain('Правовые базы');
    expect(guidance).toContain('Реестры лицензий');
  });
});

