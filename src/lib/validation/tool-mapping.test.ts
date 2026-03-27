import { describe, expect, it } from 'vitest';
import { STEP_DEFINITIONS, getStepDefinition } from './step-definitions';
import {
  buildExternalSourcesGuidance,
  resolveStepToolIds,
  resolveStepClaudeToolIds,
} from './tool-mapping';
import type { ValidationToolPolicy } from './step-llm-policy';

describe('validation tool mapping', () => {
  it('keeps role-based tool config for every validation step', () => {
    for (const step of STEP_DEFINITIONS) {
      const executorTools = resolveStepClaudeToolIds(step, 'executor');
      const criticTools = resolveStepClaudeToolIds(step, 'critic');
      const executorGoogleTools = resolveStepToolIds(step, 'executor', 'google');
      const criticGoogleTools = resolveStepToolIds(step, 'critic', 'google');

      expect(executorTools.length).toBeGreaterThan(0);
      expect(criticTools.length).toBeGreaterThan(0);
      expect(executorTools.every((id) => id.startsWith('claude:'))).toBe(true);
      expect(criticTools.every((id) => id.startsWith('claude:'))).toBe(true);
      expect(executorGoogleTools.length).toBeGreaterThan(0);
      expect(criticGoogleTools.length).toBeGreaterThan(0);
      expect(executorGoogleTools.every((id) => id.startsWith('gemini:') || id === 'claude:web_search' || id === 'claude:web_fetch')).toBe(true);
      expect(criticGoogleTools.every((id) => id.startsWith('gemini:') || id === 'claude:web_search')).toBe(true);
    }
  });

  it('enables selective critic tool access with search-only policy', () => {
    const step2 = getStepDefinition(2);
    const step3 = getStepDefinition(3);
    const step6 = getStepDefinition(6);

    expect(step2).toBeDefined();
    expect(step3).toBeDefined();
    expect(step6).toBeDefined();

    expect(resolveStepClaudeToolIds(step2!, 'critic')).toEqual(['claude:web_search']);
    expect(resolveStepClaudeToolIds(step3!, 'critic')).toEqual(['claude:web_search']);
    expect(resolveStepClaudeToolIds(step6!, 'critic')).toEqual(['claude:web_search']);
    expect(resolveStepToolIds(step2!, 'critic', 'google')).toEqual(['claude:web_search']);
    expect(resolveStepToolIds(step3!, 'critic', 'google')).toEqual(['claude:web_search']);
    expect(resolveStepToolIds(step6!, 'critic', 'google')).toEqual(['claude:web_search']);
  });

  it('builds external source guidance from hints', () => {
    const step7 = getStepDefinition(7);
    expect(step7).toBeDefined();

    const guidance = buildExternalSourcesGuidance(step7!);

    expect(guidance).toContain('Google Patents');
    expect(guidance).toContain('Правовые базы');
    expect(guidance).toContain('Реестры лицензий');
  });

  it('supports override allowlist policy for executor', () => {
    const step2 = getStepDefinition(2);
    expect(step2).toBeDefined();

    const policy: ValidationToolPolicy = {
      mode: 'override_allowlist',
      toolIds: ['claude:web_fetch'],
    };

    const anthropicTools = resolveStepToolIds(step2!, 'executor', 'anthropic', policy);
    const googleTools = resolveStepToolIds(step2!, 'executor', 'google', policy);

    expect(anthropicTools).toEqual(['claude:web_fetch']);
    expect(googleTools).toEqual(['claude:web_fetch']);
  });

  it('maps logical tool ids to provider defaults', () => {
    const step4 = getStepDefinition(4);
    expect(step4).toBeDefined();

    const policy: ValidationToolPolicy = {
      mode: 'override_allowlist',
      toolIds: ['logical:market_data', 'logical:review_mining'],
    };

    const anthropicTools = resolveStepToolIds(step4!, 'executor', 'anthropic', policy);
    const googleTools = resolveStepToolIds(step4!, 'executor', 'google', policy);
    const replicateTools = resolveStepToolIds(step4!, 'executor', 'replicate', policy);
    const groqTools = resolveStepToolIds(step4!, 'executor', 'groq', policy);
    const deepseekTools = resolveStepToolIds(step4!, 'executor', 'deepseek', policy);

    expect(anthropicTools).toEqual(['claude:web_search']);
    expect(googleTools).toEqual(['gemini:google_search']);
    expect(replicateTools).toEqual(['logical:market_data', 'logical:review_mining']);
    expect(groqTools).toEqual(['claude:web_search']);
    expect(deepseekTools).toEqual(['claude:web_search']);
  });
});

