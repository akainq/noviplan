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
const DEFAULT_GOOGLE_MODEL = 'gemini-3.1-flash-lite-preview';
const DEFAULT_REPLICATE_MODEL = 'meta/meta-llama-3-8b-instruct';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';
const DEFAULT_DEEPSEEK_MODEL = 'deepseek-reasoner';
export type ValidationPolicyTemplate =
  | 'cheap'
  | 'balanced'
  | 'quality_first'
  | 'replicate_lab'
  | 'groq_lab'
  | 'deepseek_reasoning';

/**
 * Optional role templates for fast copy/paste.
 * They are NOT auto-applied globally: source of truth is VALIDATION_STEP_ROLE_POLICIES matrix below.
 */
export const VALIDATION_ROLE_TEMPLATES: Record<
  ValidationPolicyTemplate,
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
  groq_lab: {
    executor: {
      provider: 'groq',
      model: DEFAULT_GROQ_MODEL,
      maxTokens: 3072,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['logical:market_data'],
      },
    },
    critic: {
      provider: 'groq',
      model: DEFAULT_GROQ_MODEL,
      maxTokens: 1536,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['logical:market_data'],
      },
    },
  },
  deepseek_reasoning: {
    executor: {
      provider: 'deepseek',
      model: DEFAULT_DEEPSEEK_MODEL,
      maxTokens: 4096,
      toolPolicy: DEFAULT_TOOL_POLICY,
    },
    critic: {
      provider: 'deepseek',
      model: DEFAULT_DEEPSEEK_MODEL,
      maxTokens: 2048,
      toolPolicy: {
        mode: 'override_allowlist',
        toolIds: ['claude:web_search'],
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

function buildStepPolicyFromTemplate(
  template: ValidationPolicyTemplate,
  overrides?: ValidationStepPolicyConfig,
): ValidationStepPolicyConfig {
  const base = VALIDATION_ROLE_TEMPLATES[template];
  return {
    executor: {
      ...cloneRolePolicy(base.executor),
      ...(overrides?.executor ?? {}),
    },
    critic: {
      ...cloneRolePolicy(base.critic),
      ...(overrides?.critic ?? {}),
    },
  };
}

/**
 * Source of truth for validation experiments.
 * Configure provider/model/tokens/tool allowlist per step and role.
 * This is an explicit matrix: mix any provider/model on any step/role manually.
 */
export const VALIDATION_STEP_ROLE_POLICIES: Record<StepTag, ValidationStepPolicyConfig> = {
  segment_persona: {
    executor: {
      provider: 'google',
      model: 'gemini-3.1-flash-lite-preview',
      maxTokens: 4096,
    },
    critic: {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      maxTokens: 2048,
    },
  },
  tam_sam_som: {
    executor: {
      provider: 'deepseek',
      model: 'deepseek-r1',
      maxTokens: 4096,
    },
    critic: {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      maxTokens: 2048,
    },
  },
  competitors: {
    executor: {
      provider: 'google',
      model: 'gemini-3.1-flash-lite-preview',
      maxTokens: 4096,
    },
    critic: {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      maxTokens: 2048,
    },
  },
  unit_economics: {
    executor: {
      provider: 'deepseek',
      model: 'deepseek-v3.2',
      maxTokens: 4096,
    },
    critic: {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      maxTokens: 2048,
    },
  },
  demand_signals: {
    executor: {
      provider: 'google',
      model: 'gemini-3.1-flash-lite-preview',
      maxTokens: 4096,
    },
    critic: {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      maxTokens: 2048,
    },
  },
  barriers_risks: {
    executor: {
      provider: 'anthropic',
      model: 'claude-3.5-sonnet',
      maxTokens: 4096,
    },
    critic: {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      maxTokens: 2048,
    },
  },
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
