import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { workspaces } from './workspaces';
import { ideas } from './ideas';

export const projectRoadmapStatusEnum = pgEnum('project_roadmap_status', [
  'generating',
  'ready',
  'failed',
]);

export const projectRoadmaps = pgTable(
  'project_roadmaps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    sourceIdeaId: uuid('source_idea_id').references(() => ideas.id, { onDelete: 'set null' }),
    status: projectRoadmapStatusEnum('status').notNull().default('generating'),
    contentJson: jsonb('content_json').$type<Record<string, unknown> | null>(),
    error: text('error'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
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
