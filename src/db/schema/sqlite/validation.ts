import { relations } from 'drizzle-orm';
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { ideas, ideaArtifacts } from './ideas';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

const validationRunStatusValues = [
  'pending',
  'running',
  'paused',
  'completed',
  'failed',
] as const;

const validationGoNoGoValues = ['go', 'no_go'] as const;

const validationStepTypeValues = ['human_agent', 'pure_agent'] as const;

const validationStepStatusValues = [
  'pending',
  'running',
  'awaiting_human',
  'reviewing',
  'needs_human_decision',
  'accepted',
  'rejected',
  'escalated',
  'skipped',
] as const;

const validationVerdictValues = ['ACCEPT', 'REVISE', 'REJECT'] as const;
const validationFailureReasonValues = [
  'technical_error',
  'quality_reject',
  'awaiting_human',
  'needs_human_decision',
] as const;

// ---------------------------------------------------------------------------
// validation_runs
// ---------------------------------------------------------------------------

export const validationRuns = sqliteTable(
  'validation_runs',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    ideaId: text('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    status: text('status', { enum: validationRunStatusValues })
      .default('pending')
      .notNull(),
    triggeredBy: text('triggered_by')
      .notNull()
      .references(() => users.id),
    summaryArtifactId: text('summary_artifact_id').references(
      () => ideaArtifacts.id,
      { onDelete: 'set null' },
    ),
    goNoGoDecision: text('go_no_go_decision', {
      enum: validationGoNoGoValues,
    }),
    decisionNote: text('decision_note'),
    decidedBy: text('decided_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    decidedAt: sqliteTimestamp('decided_at'),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [
    index('idx_validation_runs_idea').on(table.ideaId),
  ],
);

export const validationRunsRelations = relations(validationRuns, ({ one, many }) => ({
  idea: one(ideas, {
    fields: [validationRuns.ideaId],
    references: [ideas.id],
  }),
  triggeredByUser: one(users, {
    fields: [validationRuns.triggeredBy],
    references: [users.id],
    relationName: 'triggeredByUser',
  }),
  decidedByUser: one(users, {
    fields: [validationRuns.decidedBy],
    references: [users.id],
    relationName: 'decidedByUser',
  }),
  summaryArtifact: one(ideaArtifacts, {
    fields: [validationRuns.summaryArtifactId],
    references: [ideaArtifacts.id],
  }),
  steps: many(validationSteps),
}));

// ---------------------------------------------------------------------------
// validation_steps
// ---------------------------------------------------------------------------

export const validationSteps = sqliteTable(
  'validation_steps',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    runId: text('run_id')
      .notNull()
      .references(() => validationRuns.id, { onDelete: 'cascade' }),
    stepNumber: integer('step_number').notNull(),
    stepTag: text('step_tag').notNull(),
    stepType: text('step_type', { enum: validationStepTypeValues }).notNull(),
    status: text('status', { enum: validationStepStatusValues })
      .default('pending')
      .notNull(),
    dependsOn: text('depends_on', { mode: 'json' })
      .$type<number[]>()
      .default([])
      .notNull(),
    artifactId: text('artifact_id').references(() => ideaArtifacts.id, {
      onDelete: 'set null',
    }),
    failureReason: text('failure_reason', { enum: validationFailureReasonValues }),
    failureMessage: text('failure_message'),
    retryCount: integer('retry_count').default(0).notNull(),
    maxRetries: integer('max_retries').default(2).notNull(),
    humanReviewDeadline: sqliteTimestamp('human_review_deadline'),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [
    index('idx_validation_steps_run').on(table.runId),
  ],
);

export const validationStepsRelations = relations(validationSteps, ({ one, many }) => ({
  run: one(validationRuns, {
    fields: [validationSteps.runId],
    references: [validationRuns.id],
  }),
  artifact: one(ideaArtifacts, {
    fields: [validationSteps.artifactId],
    references: [ideaArtifacts.id],
  }),
  artifactLinks: many(validationStepArtifacts),
  reviews: many(validationReviews),
}));

// ---------------------------------------------------------------------------
// validation_step_artifacts
// ---------------------------------------------------------------------------

export const validationStepArtifacts = sqliteTable(
  'validation_step_artifacts',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    stepId: text('step_id')
      .notNull()
      .references(() => validationSteps.id, { onDelete: 'cascade' }),
    artifactId: text('artifact_id')
      .notNull()
      .references(() => ideaArtifacts.id, { onDelete: 'cascade' }),
    createdAt: sqliteTimestamp('created_at').notNull(),
  },
  (table) => [
    index('idx_validation_step_artifacts_step').on(table.stepId),
    index('idx_validation_step_artifacts_artifact').on(table.artifactId),
  ],
);

export const validationStepArtifactsRelations = relations(validationStepArtifacts, ({ one }) => ({
  step: one(validationSteps, {
    fields: [validationStepArtifacts.stepId],
    references: [validationSteps.id],
  }),
  artifact: one(ideaArtifacts, {
    fields: [validationStepArtifacts.artifactId],
    references: [ideaArtifacts.id],
  }),
}));

// ---------------------------------------------------------------------------
// validation_reviews
// ---------------------------------------------------------------------------

export const validationReviews = sqliteTable(
  'validation_reviews',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    stepId: text('step_id')
      .notNull()
      .references(() => validationSteps.id, { onDelete: 'cascade' }),
    attemptNumber: integer('attempt_number').notNull(),
    verdict: text('verdict', { enum: validationVerdictValues }).notNull(),
    score: real('score').notNull(),
    checklistResult: text('checklist_result', { mode: 'json' })
      .$type<Record<string, boolean>>()
      .notNull(),
    issues: text('issues', { mode: 'json' })
      .$type<
        Array<{
          field: string;
          severity: 'minor' | 'major' | 'critical';
          description: string;
          location: string;
        }>
      >()
      .default([])
      .notNull(),
    suggestions: text('suggestions', { mode: 'json' })
      .$type<string[]>()
      .default([])
      .notNull(),
    focusOnly: text('focus_only', { mode: 'json' })
      .$type<string[]>()
      .default([])
      .notNull(),
    createdAt: sqliteTimestamp('created_at').notNull(),
  },
  (table) => [
    index('idx_validation_reviews_step').on(table.stepId),
  ],
);

export const validationReviewsRelations = relations(validationReviews, ({ one }) => ({
  step: one(validationSteps, {
    fields: [validationReviews.stepId],
    references: [validationSteps.id],
  }),
}));
