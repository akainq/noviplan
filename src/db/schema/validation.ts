import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  real,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { ideas } from './ideas';
import { users } from './users';
import { ideaArtifacts } from './ideas';

// ---------------------------------------------------------------------------
// enums
// ---------------------------------------------------------------------------

export const validationRunStatusEnum = pgEnum('validation_run_status', [
  'pending',
  'running',
  'paused',
  'completed',
  'failed',
]);

export const validationGoNoGoEnum = pgEnum('validation_go_no_go', [
  'go',
  'no_go',
]);

export const validationStepTypeEnum = pgEnum('validation_step_type', [
  'human_agent',
  'pure_agent',
]);

export const validationStepStatusEnum = pgEnum('validation_step_status', [
  'pending',
  'running',
  'awaiting_human',
  'reviewing',
  'needs_human_decision',
  'accepted',
  'rejected',
  'escalated',
  'skipped',
]);

export const validationVerdictEnum = pgEnum('validation_verdict', [
  'ACCEPT',
  'REVISE',
  'REJECT',
]);

export const validationFailureReasonEnum = pgEnum('validation_failure_reason', [
  'technical_error',
  'quality_reject',
  'awaiting_human',
  'needs_human_decision',
]);

// ---------------------------------------------------------------------------
// validation_runs
// ---------------------------------------------------------------------------

export const validationRuns = pgTable(
  'validation_runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ideaId: uuid('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    status: validationRunStatusEnum('status').default('pending').notNull(),
    triggeredBy: uuid('triggered_by')
      .notNull()
      .references(() => users.id),
    summaryArtifactId: uuid('summary_artifact_id').references(
      () => ideaArtifacts.id,
      { onDelete: 'set null' },
    ),
    goNoGoDecision: validationGoNoGoEnum('go_no_go_decision'),
    decisionNote: text('decision_note'),
    decidedBy: uuid('decided_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    decidedAt: timestamp('decided_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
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

export const validationSteps = pgTable(
  'validation_steps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    runId: uuid('run_id')
      .notNull()
      .references(() => validationRuns.id, { onDelete: 'cascade' }),
    stepNumber: integer('step_number').notNull(),
    stepTag: varchar('step_tag', { length: 50 }).notNull(),
    stepType: validationStepTypeEnum('step_type').notNull(),
    status: validationStepStatusEnum('status').default('pending').notNull(),
    dependsOn: jsonb('depends_on').$type<number[]>().default([]).notNull(),
    artifactId: uuid('artifact_id').references(() => ideaArtifacts.id, {
      onDelete: 'set null',
    }),
    failureReason: validationFailureReasonEnum('failure_reason'),
    failureMessage: text('failure_message'),
    retryCount: integer('retry_count').default(0).notNull(),
    maxRetries: integer('max_retries').default(2).notNull(),
    humanReviewDeadline: timestamp('human_review_deadline'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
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

export const validationStepArtifacts = pgTable(
  'validation_step_artifacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    stepId: uuid('step_id')
      .notNull()
      .references(() => validationSteps.id, { onDelete: 'cascade' }),
    artifactId: uuid('artifact_id')
      .notNull()
      .references(() => ideaArtifacts.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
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

export const validationReviews = pgTable(
  'validation_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    stepId: uuid('step_id')
      .notNull()
      .references(() => validationSteps.id, { onDelete: 'cascade' }),
    attemptNumber: integer('attempt_number').notNull(),
    verdict: validationVerdictEnum('verdict').notNull(),
    score: real('score').notNull(),
    checklistResult: jsonb('checklist_result')
      .$type<Record<string, boolean>>()
      .notNull(),
    issues: jsonb('issues')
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
    suggestions: jsonb('suggestions').$type<string[]>().default([]).notNull(),
    focusOnly: jsonb('focus_only').$type<string[]>().default([]).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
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
