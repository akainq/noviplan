import type { LlmProvider } from '@/lib/agents/llm-router';
import type { StepTag, ValidationToolRole } from './step-definitions';

export type ValidationLogicalToolId =
  | 'logical:market_data'
  | 'logical:traffic_intel'
  | 'logical:review_mining';

export type ValidationToolId = string | ValidationLogicalToolId;

export type ValidationToolPolicy =
  | { mode: 'inherit_step_defaults' }
  | { mode: 'override_allowlist'; toolIds: ValidationToolId[] };

export interface ValidationStepRolePolicy {
  provider?: LlmProvider;
  model?: string;
  maxTokens?: number;
  toolPolicy?: ValidationToolPolicy;
}

type ValidationStepPolicyConfig = Partial<Record<ValidationToolRole, ValidationStepRolePolicy>>;

const DEFAULT_TOOL_POLICY: ValidationToolPolicy = { mode: 'inherit_step_defaults' };
const DEFAULT_ANTHROPIC_MODEL = 'claude-sonnet-4-20250514';
const DEFAULT_GOOGLE_MODEL = 'gemini-3.1-flash-lite';
const DEFAULT_REPLICATE_MODEL = 'meta/meta-llama-3-8b-instruct';
const STEP_TAGS: StepTag[] = [
  'segment_persona',
  'tam_sam_som',
  'competitors',
  'unit_economics',
  'demand_signals',
  'barriers_risks',
];

export type ValidationPolicyPreset = 'cheap' | 'balanced' | 'quality_first' | 'replicate_lab';

/**
 * Switch profile here for quick cost/quality experiments.
 */
export const ACTIVE_VALIDATION_POLICY_PRESET: ValidationPolicyPreset = 'balanced';

const PRESET_ROLE_POLICIES: Record<
  ValidationPolicyPreset,
  Record<ValidationToolRole, ValidationStepRolePolicy>
> = {
  cheap: {
    executor: {
      provider: 'google',
      model: DEFAULT_GOOGLE_MODEL,
      maxTokens: 3072,
      toolPolicy: DEFAULT_TOOL_POLICY,
    },
    critic: {
      provider: 'google',
      model: DEFAULT_GOOGLE_MODEL,
      maxTokens: 1536,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['gemini:google_search'],
      },
    },
  },
  balanced: {
    executor: {
      provider: 'google',
      model: DEFAULT_GOOGLE_MODEL,
      maxTokens: 4096,
      toolPolicy: DEFAULT_TOOL_POLICY,
    },
    critic: {
      provider: 'anthropic',
      model: DEFAULT_ANTHROPIC_MODEL,
      maxTokens: 2048,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['claude:web_search'],
      },
    },
  },
  quality_first: {
    executor: {
      provider: 'anthropic',
      model: DEFAULT_ANTHROPIC_MODEL,
      maxTokens: 6144,
      toolPolicy: DEFAULT_TOOL_POLICY,
    },
    critic: {
      provider: 'anthropic',
      model: DEFAULT_ANTHROPIC_MODEL,
      maxTokens: 3072,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['claude:web_search'],
      },
    },
  },
  replicate_lab: {
    executor: {
      provider: 'replicate',
      model: DEFAULT_REPLICATE_MODEL,
      maxTokens: 4096,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['logical:market_data'],
      },
    },
    critic: {
      provider: 'replicate',
      model: DEFAULT_REPLICATE_MODEL,
      maxTokens: 2048,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['logical:market_data'],
      },
    },
  },
};

function cloneRolePolicy(policy: ValidationStepRolePolicy): ValidationStepRolePolicy {
  return {
    ...policy,
    toolPolicy: policy.toolPolicy
      ? {
          ...policy.toolPolicy,
          ...(policy.toolPolicy.mode === 'override_allowlist'
            ? { toolIds: [...policy.toolPolicy.toolIds] }
            : {}),
        }
      : undefined,
  };
}

function buildPresetPolicies(
  preset: ValidationPolicyPreset,
): Partial<Record<StepTag, ValidationStepPolicyConfig>> {
  const presetRoles = PRESET_ROLE_POLICIES[preset];
  const result: Partial<Record<StepTag, ValidationStepPolicyConfig>> = {};

  for (const stepTag of STEP_TAGS) {
    result[stepTag] = {
      executor: cloneRolePolicy(presetRoles.executor),
      critic: cloneRolePolicy(presetRoles.critic),
    };
  }

  return result;
}

/**
 * Source of truth for validation experiments.
 * Configure provider/model/tokens/tool allowlist per step tag and role.
 */
export const VALIDATION_STEP_ROLE_POLICIES: Partial<Record<StepTag, ValidationStepPolicyConfig>> = {
  ...buildPresetPolicies(ACTIVE_VALIDATION_POLICY_PRESET),
};

export function resolveValidationStepRolePolicy(
  stepTag: StepTag,
  role: ValidationToolRole,
): ValidationStepRolePolicy {
  const stepPolicy = VALIDATION_STEP_ROLE_POLICIES[stepTag];
  const rolePolicy = stepPolicy?.[role];

  if (!rolePolicy) {
    return { toolPolicy: DEFAULT_TOOL_POLICY };
  }

  return {
    ...rolePolicy,
    toolPolicy: rolePolicy.toolPolicy ?? DEFAULT_TOOL_POLICY,
  };
}
