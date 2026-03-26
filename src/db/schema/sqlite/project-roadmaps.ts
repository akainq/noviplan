import { relations } from 'drizzle-orm';
import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { ideas } from './ideas';
import { projects } from './projects';
import { sqliteTimestamp, sqliteUuid } from './helpers';
import { workspaces } from './workspaces';

const projectRoadmapStatusValues = ['generating', 'ready', 'failed'] as const;

export const projectRoadmaps = sqliteTable(
  'project_roadmaps',
  {
    id: sqliteUuid('id').primaryKey().notNull(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    sourceIdeaId: text('source_idea_id').references(() => ideas.id, { onDelete: 'set null' }),
    status: text('status', { enum: projectRoadmapStatusValues }).notNull().default('generating'),
    contentJson: text('content_json', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    error: text('error'),
    createdAt: sqliteTimestamp('created_at').notNull(),
    updatedAt: sqliteTimestamp('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('project_roadmaps_project_unique').on(table.projectId),
    index('idx_project_roadmaps_workspace').on(table.workspaceId),
  ],
);

export const projectRoadmapsRelations = relations(projectRoadmaps, ({ one }) => ({
  project: one(projects, {
    fields: [projectRoadmaps.projectId],
    references: [projects.id],
  }),
  workspace: one(workspaces, {
    fields: [projectRoadmaps.workspaceId],
    references: [workspaces.id],
  }),
  sourceIdea: one(ideas, {
    fields: [projectRoadmaps.sourceIdeaId],
    references: [ideas.id],
  }),
}));
