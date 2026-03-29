import { relations } from 'drizzle-orm';
import { index, integer, sqliteTable, text, type AnySQLiteColumn } from 'drizzle-orm/sqlite-core';
import { workspaces } from './workspaces';
import { projects } from './projects';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

const ideaStatusValues = [
  'draft',
  'evaluating',
  'researching',
  'decided',
  'promoted',
  'rejected',
  'paused',
] as const;

const ideaTaskStatusValues = ['todo', 'in_progress', 'review', 'done'] as const;
const executorTypeValues = ['human', 'agent'] as const;
const agentStatusValues = ['idle', 'estimating', 'queued', 'running', 'done', 'failed'] as const;
const artifactTypeValues = ['research', 'document', 'analysis', 'brief', 'other'] as const;
const authorTypeValues = ['human', 'agent'] as const;
const priorityValues = ['low', 'medium', 'high', 'urgent'] as const;

// ---------------------------------------------------------------------------
// ideas
// ---------------------------------------------------------------------------

export const ideas = sqliteTable(
  'ideas',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    number: integer('number').notNull().default(0),
    slug: text('slug').notNull().default(''),
    title: text('title').notNull(),
    description: text('description'),
    status: text('status', { enum: ideaStatusValues }).default('draft'),
    goalText: text('goal_text'),
    decisionNote: text('decision_note'),
    promotedProjectId: text('promoted_project_id').references(() => projects.id, {
      onDelete: 'set null',
    }),
    authorId: text('author_id').references(() => users.id, { onDelete: 'set null' }),
    priority: text('priority', { enum: priorityValues }).default('medium'),
    position: integer('position').notNull(),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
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

export const ideaTasks = sqliteTable(
  'idea_tasks',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    ideaId: text('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    status: text('status', { enum: ideaTaskStatusValues }).default('todo'),
    executorType: text('executor_type', { enum: executorTypeValues }).default('human'),
    assigneeId: text('assignee_id').references(() => users.id, { onDelete: 'set null' }),
    agentSkillId: text('agent_skill_id'),
    agentStatus: text('agent_status', { enum: agentStatusValues }).default('idle'),
    agentResult: text('agent_result'),
    targetArtifactId: text('target_artifact_id').references((): AnySQLiteColumn => ideaArtifacts.id, {
      onDelete: 'set null',
    }),
    priority: text('priority', { enum: priorityValues }).default('medium'),
    position: integer('position').notNull(),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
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

export const ideaArtifacts = sqliteTable(
  'idea_artifacts',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    ideaId: text('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    ideaTaskId: text('idea_task_id').references(() => ideaTasks.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    artifactType: text('artifact_type', { enum: artifactTypeValues }).default('other'),
    authorType: text('author_type', { enum: authorTypeValues }).default('human'),
    authorId: text('author_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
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

export const ideaComments = sqliteTable(
  'idea_comments',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    ideaId: text('idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    ideaTaskId: text('idea_task_id').references(() => ideaTasks.id, {
      onDelete: 'set null',
    }),
    ideaArtifactId: text('idea_artifact_id').references(() => ideaArtifacts.id, {
      onDelete: 'set null',
    }),
    authorId: text('author_id')
      .notNull()
      .references(() => users.id),
    authorType: text('author_type', { enum: authorTypeValues }).default('human'),
    content: text('content').notNull(),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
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
