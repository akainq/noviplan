import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { projects } from './projects';
import { users } from './users';
import { artifactTypeEnum, authorTypeEnum } from './ideas';

export const projectArtifactSourceEnum = pgEnum('project_artifact_source', [
  'idea_artifact',
  'idea_comment',
  'agent_result',
  'manual',
  'task_result',
]);

export const projectArtifacts = pgTable(
  'project_artifacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 500 }).notNull(),
    content: text('content').notNull(),
    artifactType: artifactTypeEnum('artifact_type').default('other'),
    sourceType: projectArtifactSourceEnum('source_type').default('manual'),
    sourceId: uuid('source_id'),
    authorType: authorTypeEnum('author_type').default('human'),
    authorId: uuid('author_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_project_artifacts_project').on(table.projectId),
  ],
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
