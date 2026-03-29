import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { workspaces } from './workspaces';
import { projects } from './projects';
import { users } from './users';
import { priorityEnum } from './tasks';

export const ideaStatusEnum = pgEnum('idea_status', [
  'draft',
  'evaluating',
  'researching',
  'decided',
  'promoted',
  'rejected',
  'paused',
]);

export const ideaTaskStatusEnum = pgEnum('idea_task_status', [
  'todo',
  'in_progress',
  'review',
  'done',
]);

export const executorTypeEnum = pgEnum('executor_type', ['human', 'agent']);

export const agentStatusEnum = pgEnum('agent_status', [
  'idle',
  'estimating',
  'queued',
  'running',
  'done',
  'failed',
]);

export const artifactTypeEnum = pgEnum('artifact_type', [
  'research',
  'document',
  'analysis',
  'brief',
  'other',
]);

export const authorTypeEnum = pgEnum('author_type', ['human', 'agent']);

// ---------------------------------------------------------------------------
// ideas
// ---------------------------------------------------------------------------

export const ideas = pgTable(
  'ideas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    number: integer('number').notNull().default(0),
    slug: varchar('slug', { length: 20 }).notNull().default(''),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    status: ideaStatusEnum('status').default('draft'),
    goalText: text('goal_text'),
    decisionNote: text('decision_note'),
    promotedProjectId: uuid('promoted_project_id').references(() => projects.id, {
      onDelete: 'set null',
    }),
    authorId: uuid('author_id').references(() => users.id, { onDelete: 'set null' }),
    priority: priorityEnum('priority').default('medium'),
    position: integer('position').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_ideas_workspace').on(table.workspaceId),
    index('idx_ideas_workspace_status').on(table.workspaceId, table.status),
  ],
);

export const ideasRelations = relations(ideas, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [ideas.workspaceId],
    references: [workspaces.id],
  }),
  promotedProject: one(projects, {
    fields: [ideas.promotedProjectId],
    references: [projects.id],
  }),
  author: one(users, {
    fields: [ideas.authorId],
    references: [users.id],
  }),
  tasks: many(ideaTasks),
  artifacts: many(ideaArtifacts),
  comments: many(ideaComments),
}));

// ---------------------------------------------------------------------------
// idea_tasks
// ---------------------------------------------------------------------------

export const ideaTasks = pgTable(
  'idea_tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ideaId: uuid('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    status: ideaTaskStatusEnum('status').default('todo'),
    executorType: executorTypeEnum('executor_type').default('human'),
    assigneeId: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
    agentSkillId: varchar('agent_skill_id', { length: 100 }),
    agentStatus: agentStatusEnum('agent_status').default('idle'),
    agentResult: text('agent_result'),
    targetArtifactId: uuid('target_artifact_id').references((): AnyPgColumn => ideaArtifacts.id, {
      onDelete: 'set null',
    }),
    priority: priorityEnum('priority').default('medium'),
    position: integer('position').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_idea_tasks_idea').on(table.ideaId)],
);

export const ideaTasksRelations = relations(ideaTasks, ({ one }) => ({
  idea: one(ideas, {
    fields: [ideaTasks.ideaId],
    references: [ideas.id],
  }),
  assignee: one(users, {
    fields: [ideaTasks.assigneeId],
    references: [users.id],
  }),
  targetArtifact: one(ideaArtifacts, {
    fields: [ideaTasks.targetArtifactId],
    references: [ideaArtifacts.id],
  }),
}));

// ---------------------------------------------------------------------------
// idea_artifacts
// ---------------------------------------------------------------------------

export const ideaArtifacts = pgTable(
  'idea_artifacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ideaId: uuid('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    ideaTaskId: uuid('idea_task_id').references(() => ideaTasks.id, {
      onDelete: 'set null',
    }),
    title: varchar('title', { length: 500 }).notNull(),
    content: text('content').notNull(),
    artifactType: artifactTypeEnum('artifact_type').default('other'),
    authorType: authorTypeEnum('author_type').default('human'),
    authorId: uuid('author_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_idea_artifacts_idea').on(table.ideaId)],
);

export const ideaArtifactsRelations = relations(ideaArtifacts, ({ one }) => ({
  idea: one(ideas, {
    fields: [ideaArtifacts.ideaId],
    references: [ideas.id],
  }),
  ideaTask: one(ideaTasks, {
    fields: [ideaArtifacts.ideaTaskId],
    references: [ideaTasks.id],
  }),
  author: one(users, {
    fields: [ideaArtifacts.authorId],
    references: [users.id],
  }),
}));

// ---------------------------------------------------------------------------
// idea_comments
// ---------------------------------------------------------------------------

export const ideaComments = pgTable(
  'idea_comments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ideaId: uuid('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    ideaTaskId: uuid('idea_task_id').references(() => ideaTasks.id, {
      onDelete: 'set null',
    }),
    ideaArtifactId: uuid('idea_artifact_id').references(() => ideaArtifacts.id, {
      onDelete: 'set null',
    }),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id),
    authorType: authorTypeEnum('author_type').default('human'),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_idea_comments_idea').on(table.ideaId)],
);

export const ideaCommentsRelations = relations(ideaComments, ({ one }) => ({
  idea: one(ideas, {
    fields: [ideaComments.ideaId],
    references: [ideas.id],
  }),
  ideaTask: one(ideaTasks, {
    fields: [ideaComments.ideaTaskId],
    references: [ideaTasks.id],
  }),
  ideaArtifact: one(ideaArtifacts, {
    fields: [ideaComments.ideaArtifactId],
    references: [ideaArtifacts.id],
  }),
  author: one(users, {
    fields: [ideaComments.authorId],
    references: [users.id],
  }),
}));
