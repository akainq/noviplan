# Validation Runbook

## Purpose

Quick operational guide for stuck validation runs when artifacts are irrelevant or retry context is weak.

## 1) Clean contaminated context

Use this when critic reviews reference unrelated artifacts.

1. Identify unrelated artifacts in `idea_artifacts` for the target idea.
2. Remove or archive those artifacts so they are not provided to executor/critic context.
3. Leave an operator note in `idea_comments` with artifact IDs and reason.

## 2) Restart validation safely

1. Confirm no active run is still processing (`validation_runs.status = running`).
2. Trigger restart for idea (`/api/ideas/[ideaId]/validate/restart`).
3. Monitor first minutes for step-level failures.

## 3) Retry format requirements

Never send plain generic text. Use structured blocks:

- `criterion`: checklist key (for example `segment_sizes`)
- `fact`: concrete evidence, number, or observation
- `source`: URL/report/interview reference

Example:

- criterion: `segment_sizes`
- fact: `~12,000 relevant university/private labs in EU market`
- source: `Eurostat 2025 + OECD R&D expenditure report`

## 4) Diagnose stop reason

In UI/API inspect:

- `failureReason = technical_error` -> tool/runtime issue (API key, tool outage, DB)
- `failureReason = quality_reject` -> critic rejected due checklist gaps
- `failureReason = awaiting_human` -> manual review required

## 5) Escalation checklist

Escalate to engineering when:

- technical error repeats after restart;
- step has no artifact generated but status becomes rejected/escalated;
- multiple steps reuse stale/irrelevant artifact content.
