# Validation LLM Policy

This module supports per-step and per-role model routing for validation.

## Where to configure

Edit `src/lib/validation/step-llm-policy.ts`.

Main entry:

- `VALIDATION_STEP_ROLE_POLICIES`

Optional helper templates:

- `VALIDATION_ROLE_TEMPLATES.cheap`
- `VALIDATION_ROLE_TEMPLATES.balanced`
- `VALIDATION_ROLE_TEMPLATES.quality_first`
- `VALIDATION_ROLE_TEMPLATES.replicate_lab`
- `VALIDATION_ROLE_TEMPLATES.groq_lab`

Key shape:

- `stepTag -> { executor, critic }`
- each role supports:
  - `provider?: 'anthropic' | 'google' | 'replicate' | 'groq'`
  - `model?: string`
  - `maxTokens?: number`
  - `toolPolicy?: { mode: 'inherit_step_defaults' } | { mode: 'override_allowlist'; toolIds: string[] }`

Environment keys:

- `ANTHROPIC_API_KEY`
- `GEMINI_API_KEY`
- `REPLICATE_API_TOKEN` (or `REPLICATE_API_KEY`)
- `GROQ_API_KEY`

## Examples

### Matrix-first (recommended)

```ts
export const VALIDATION_STEP_ROLE_POLICIES = {
  segment_persona: {
    executor: {
      provider: 'google',
      model: 'gemini-3.1-flash-lite-preview',
      maxTokens: 4096,
    },
    critic: {
      provider: 'anthropic',
      model: 'claude-sonnet-4-20250514',
      maxTokens: 2048,
      toolPolicy: { mode: 'override_allowlist', toolIds: ['claude:web_search'] },
    },
  },
  competitors: {
    executor: {
      provider: 'groq',
      model: 'openai/gpt-oss-20b',
      maxTokens: 3072,
    },
    critic: {
      provider: 'replicate',
      model: 'meta/meta-llama-3-8b-instruct',
      maxTokens: 2048,
      toolPolicy: { mode: 'override_allowlist', toolIds: ['logical:market_data'] },
    },
  },
  // ... other StepTag entries
};
```

### Use template as a base for one step (optional)

```ts
segment_persona: {
  executor: {
    ...VALIDATION_ROLE_TEMPLATES.balanced.executor,
    model: 'gemini-3.1-pro',
  },
  critic: {
    ...VALIDATION_ROLE_TEMPLATES.balanced.critic,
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

### Run validation on a Groq model

```ts
segment_persona: {
  executor: {
    provider: 'groq',
    model: 'openai/gpt-oss-20b',
    maxTokens: 3072,
    toolPolicy: {
      mode: 'override_allowlist',
      toolIds: ['logical:market_data'],
    },
  },
  critic: {
    provider: 'groq',
    model: 'openai/gpt-oss-20b',
    maxTokens: 1536,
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
- Groq provider supports built-in server-side web tools:
  - for `openai/gpt-oss-*`: `browser_search`
  - for `groq/compound*`: `web_search` + `visit_website`
- Unsupported tools do not fail execution; router emits warnings and continues with available tools.

## Replicate/Groq pre-research stage

When validation role uses `provider: 'replicate'` or `provider: 'groq'`, pipeline runs an additional pre-research pass **before** the main model call:

- If `GEMINI_API_KEY` is available, it gathers facts via Gemini search grounding.
- Else, if `ANTHROPIC_API_KEY` is available, it gathers facts via Claude web tools.
- The collected brief is appended to the final prompt sent to Replicate/Groq model.
- If neither key is configured, step still runs, but without external pre-research data.

For Groq this pre-research is additive: the main Groq call can also use its own built-in web tools when tool routing enables search/fetch.

## Logical tool ids (future API placeholders)

Current logical IDs:

- `logical:market_data`
- `logical:traffic_intel`
- `logical:review_mining`

They are mapped to provider-safe search defaults until real integrations are implemented.
