import { describe, expect, it } from 'vitest';
import {
  ACTIVE_VALIDATION_POLICY_PRESET,
  VALIDATION_STEP_ROLE_POLICIES,
  resolveValidationStepRolePolicy,
} from './step-llm-policy';

describe('validation step llm policy', () => {
  it('returns default inherit policy when no override is defined', () => {
    const policy = resolveValidationStepRolePolicy('segment_persona', 'executor');

    expect(policy.toolPolicy).toBeDefined();
  });

  it('uses a known active preset with explicit model defaults', () => {
    expect(['cheap', 'balanced', 'quality_first', 'replicate_lab']).toContain(
      ACTIVE_VALIDATION_POLICY_PRESET,
    );
    const policy = resolveValidationStepRolePolicy('tam_sam_som', 'critic');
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
});
