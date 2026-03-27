# Validation LLM Policy

This module supports per-step and per-role model routing for validation.

## Where to configure

Edit `src/lib/validation/step-llm-policy.ts`.

Main entry:

- `VALIDATION_STEP_ROLE_POLICIES`
- `ACTIVE_VALIDATION_POLICY_PRESET`

Built-in presets:

- `cheap` — minimum cost, both roles on fast Google profile
- `balanced` — cheap executor + stricter critic
- `quality_first` — both roles on stricter Anthropic profile
- `replicate_lab` — both roles on Replicate model for catalog experiments

Key shape:

- `stepTag -> { executor, critic }`
- each role supports:
  - `provider?: 'anthropic' | 'google' | 'replicate'`
  - `model?: string`
  - `maxTokens?: number`
  - `toolPolicy?: { mode: 'inherit_step_defaults' } | { mode: 'override_allowlist'; toolIds: string[] }`

Environment keys:

- `ANTHROPIC_API_KEY`
- `GEMINI_API_KEY`
- `REPLICATE_API_TOKEN` (or `REPLICATE_API_KEY`)

## Examples

### Switch preset for quick experiments

```ts
export const ACTIVE_VALIDATION_POLICY_PRESET: ValidationPolicyPreset = 'cheap';
```

### Different models for step 2 executor and critic

```ts
segment_persona: {
  executor: {
    provider: 'google',
    model: 'gemini-3.1-flash-lite',
    maxTokens: 4096,
  },
  critic: {
    provider: 'anthropic',
    model: 'claude-sonnet-4-20250514',
    maxTokens: 2048,
  },
}
```

### Different models for step 3 executor and critic

```ts
tam_sam_som: {
  executor: {
    provider: 'google',
    model: 'gemini-3.1-pro',
    maxTokens: 6144,
  },
  critic: {
    provider: 'anthropic',
    model: 'claude-sonnet-4-20250514',
    maxTokens: 2048,
  },
}
```

### Run validation on a Replicate catalog model

```ts
segment_persona: {
  executor: {
    provider: 'replicate',
    model: 'meta/meta-llama-3-8b-instruct',
    maxTokens: 4096,
    toolPolicy: {
      mode: 'override_allowlist',
      toolIds: ['logical:market_data'],
    },
  },
  critic: {
    provider: 'replicate',
    model: 'meta/meta-llama-3-8b-instruct',
    maxTokens: 2048,
    toolPolicy: {
      mode: 'override_allowlist',
      toolIds: ['logical:market_data'],
    },
  },
}
```

### Override tool allowlist for a role

```ts
competitors: {
  executor: {
    toolPolicy: {
      mode: 'override_allowlist',
      toolIds: ['logical:market_data', 'claude:web_search'],
    },
  },
}
```

## Tool routing behavior

- `inherit_step_defaults` uses tools from `step-definitions.ts` and external hints.
- `override_allowlist` ignores step default tools and uses only provided `toolIds`.
- If resolved tools are empty for provider, fallback search is applied:
  - anthropic: `claude:web_search`
  - google: `gemini:google_search`
- Replicate provider currently runs in plain completion mode (tool calls are not executed yet).
- Unsupported tools do not fail execution; router emits warnings and continues with available tools.

## Logical tool ids (future API placeholders)

Current logical IDs:

- `logical:market_data`
- `logical:traffic_intel`
- `logical:review_mining`

They are mapped to provider-safe search defaults until real integrations are implemented.
