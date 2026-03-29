import { describe, expect, it } from 'vitest';
import {
  VALIDATION_STEP_ROLE_POLICIES,
  VALIDATION_ROLE_TEMPLATES,
  resolveValidationStepRolePolicy,
} from './step-llm-policy';

describe('validation step llm policy', () => {
  it('returns default inherit policy when no override is defined', () => {
    const policy = resolveValidationStepRolePolicy('segment_persona', 'executor');

    expect(policy.toolPolicy).toBeDefined();
  });

  it('exposes reusable role templates but resolves from step matrix', () => {
    expect(VALIDATION_ROLE_TEMPLATES.balanced.executor.provider).toBe('google');
    expect(VALIDATION_ROLE_TEMPLATES.balanced.critic.provider).toBe('anthropic');
    expect(VALIDATION_ROLE_TEMPLATES.deepseek_reasoning.executor.provider).toBe('deepseek');
    expect(VALIDATION_ROLE_TEMPLATES.deepseek_reasoning.executor.model).toBe('deepseek-reasoner');

    const policy = resolveValidationStepRolePolicy('tam_sam_som', 'critic');
    expect(policy.provider).toBeDefined();
    expect(policy.model).toBeDefined();
  });

  it('returns role specific override when configured', () => {
    const previous = VALIDATION_STEP_ROLE_POLICIES.segment_persona;
    try {
      VALIDATION_STEP_ROLE_POLICIES.segment_persona = {
        ...previous,
        critic: {
          provider: 'anthropic',
          model: 'claude-sonnet-4-20250514',
          maxTokens: 1536,
          toolPolicy: {
            mode: 'override_allowlist',
            toolIds: ['claude:web_search'],
          },
        },
      };

      const policy = resolveValidationStepRolePolicy('segment_persona', 'critic');

      expect(policy.provider).toBe('anthropic');
      expect(policy.model).toBe('claude-sonnet-4-20250514');
      expect(policy.maxTokens).toBe(1536);
      expect(policy.toolPolicy).toEqual({
        mode: 'override_allowlist',
        toolIds: ['claude:web_search'],
      });
    } finally {
      VALIDATION_STEP_ROLE_POLICIES.segment_persona = previous;
    }
  });

  it('supports mixed providers/models per step and role', () => {
    const previousSegment = VALIDATION_STEP_ROLE_POLICIES.segment_persona;
    const previousCompetitors = VALIDATION_STEP_ROLE_POLICIES.competitors;
    try {
      VALIDATION_STEP_ROLE_POLICIES.segment_persona = {
        executor: {
          provider: 'google',
          model: 'gemini-3.1-flash-lite-preview',
          maxTokens: 3000,
        },
        critic: {
          provider: 'anthropic',
          model: 'claude-sonnet-4-20250514',
          maxTokens: 2000,
        },
      };
      VALIDATION_STEP_ROLE_POLICIES.competitors = {
        executor: {
          provider: 'groq',
          model: 'openai/gpt-oss-20b',
          maxTokens: 2500,
        },
        critic: {
          provider: 'replicate',
          model: 'meta/meta-llama-3-8b-instruct',
          maxTokens: 1800,
        },
      };

      const segmentExecutor = resolveValidationStepRolePolicy('segment_persona', 'executor');
      const competitorsExecutor = resolveValidationStepRolePolicy('competitors', 'executor');
      const competitorsCritic = resolveValidationStepRolePolicy('competitors', 'critic');

      expect(segmentExecutor.provider).toBe('google');
      expect(competitorsExecutor.provider).toBe('groq');
      expect(competitorsCritic.provider).toBe('replicate');
      expect(competitorsExecutor.model).toBe('openai/gpt-oss-20b');
    } finally {
      VALIDATION_STEP_ROLE_POLICIES.segment_persona = previousSegment;
      VALIDATION_STEP_ROLE_POLICIES.competitors = previousCompetitors;
    }
  });
});
