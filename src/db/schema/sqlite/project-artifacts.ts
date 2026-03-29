import { relations } from 'drizzle-orm';
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { projects } from './projects';
import { users } from './users';
import { sqliteTimestamp, sqliteUuid } from './helpers';

const artifactTypeValues = ['research', 'document', 'analysis', 'brief', 'other'] as const;
const authorTypeValues = ['human', 'agent'] as const;
const projectArtifactSourceValues = [
  'idea_artifact',
  'idea_comment',
  'agent_result',
  'manual',
  'task_result',
] as const;

export const projectArtifacts = sqliteTable(
  'project_artifacts',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    artifactType: text('artifact_type', { enum: artifactTypeValues }).default('other'),
    sourceType: text('source_type', { enum: projectArtifactSourceValues }).default('manual'),
    sourceId: text('source_id'),
    authorType: text('author_type', { enum: authorTypeValues }).default('human'),
    authorId: text('author_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [index('idx_project_artifacts_project').on(table.projectId)],
);

export const projectArtifactsRelations = relations(projectArtifacts, ({ one }) => ({
  project: one(projects, {
    fields: [projectArtifacts.projectId],
    references: [projects.id],
  }),
  author: one(users, {
    fields: [projectArtifacts.authorId],
    references: [users.id],
  }),
}));
