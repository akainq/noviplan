import { db } from '@/db';
import { eq, and, asc } from 'drizzle-orm';
import {
  ideas,
  ideaTasks,
  ideaArtifacts,
  ideaComments,
  projects,
  projectArtifacts,
  tasks,
  comments,
} from '@/db/schema';
import type { ToolAdapter } from './registry';

export function createToolAdapter(opts: {
  ideaId: string;
  taskId: string;
  userId: string;
  workspaceId: string;
  projectId?: string;
}): ToolAdapter {
  const { ideaId, taskId, userId, workspaceId, projectId } = opts;
  const isProjectContext = !!projectId && !ideaId;

  return {
    async listProjects() {
      return db
        .select({
          id: projects.id,
          name: projects.name,
          prefix: projects.prefix,
        })
        .from(projects)
        .where(eq(projects.workspaceId, workspaceId))
        .orderBy(asc(projects.name));
    },

    async listIdeaTasks() {
      if (isProjectContext) {
        return db
          .select({
            id: tasks.id,
            title: tasks.title,
            status: tasks.columnId,
            executorType: tasks.executorType,
          })
          .from(tasks)
          .where(eq(tasks.projectId, projectId))
          .orderBy(asc(tasks.position));
      }
      return db
        .select({
          id: ideaTasks.id,
          title: ideaTasks.title,
          status: ideaTasks.status,
          executorType: ideaTasks.executorType,
        })
        .from(ideaTasks)
        .where(eq(ideaTasks.ideaId, ideaId))
        .orderBy(asc(ideaTasks.position));
    },

    async listIdeaArtifacts() {
      if (isProjectContext) {
        return db
          .select({
            id: projectArtifacts.id,
            title: projectArtifacts.title,
            content: projectArtifacts.content,
            artifactType: projectArtifacts.artifactType,
          })
          .from(projectArtifacts)
          .where(eq(projectArtifacts.projectId, projectId))
          .orderBy(asc(projectArtifacts.createdAt));
      }
      return db
        .select({
          id: ideaArtifacts.id,
          title: ideaArtifacts.title,
          content: ideaArtifacts.content,
          artifactType: ideaArtifacts.artifactType,
        })
        .from(ideaArtifacts)
        .where(eq(ideaArtifacts.ideaId, ideaId))
        .orderBy(asc(ideaArtifacts.createdAt));
    },

    async createIdeaArtifact(data) {
      if (isProjectContext) {
        const [artifact] = await db
          .insert(projectArtifacts)
          .values({
            projectId,
            title: data.title,
            content: data.content,
            artifactType: data.artifactType,
            sourceType: 'agent_result',
            authorType: 'agent',
            authorId: userId,
          })
          .returning({ id: projectArtifacts.id });
        return artifact;
      }
      const [artifact] = await db
        .insert(ideaArtifacts)
        .values({
          ideaId,
          ideaTaskId: taskId,
          title: data.title,
          content: data.content,
          artifactType: data.artifactType,
          authorType: 'agent',
          authorId: userId,
        })
        .returning({ id: ideaArtifacts.id });
      return artifact;
    },

    async updateIdeaArtifact(artifactId: string, data: { title?: string; content: string }) {
      if (isProjectContext) {
        const update: Record<string, unknown> = {
          content: data.content,
          updatedAt: new Date(),
        };
        if (data.title) update.title = data.title;
        const [artifact] = await db
          .update(projectArtifacts)
          .set(update)
          .where(and(eq(projectArtifacts.id, artifactId), eq(projectArtifacts.projectId, projectId)))
          .returning({ id: projectArtifacts.id });
        return artifact;
      }
      const update: Record<string, unknown> = {
        content: data.content,
        updatedAt: new Date(),
      };
      if (data.title) update.title = data.title;
      const [artifact] = await db
        .update(ideaArtifacts)
        .set(update)
        .where(and(eq(ideaArtifacts.id, artifactId), eq(ideaArtifacts.ideaId, ideaId)))
        .returning({ id: ideaArtifacts.id });
      return artifact;
    },

    async addIdeaComment(content: string) {
      if (isProjectContext) {
        const [comment] = await db
          .insert(comments)
          .values({
            taskId,
            authorId: userId,
            authorType: 'agent',
            content,
          })
          .returning({ id: comments.id });
        return comment;
      }
      const [comment] = await db
        .insert(ideaComments)
        .values({
          ideaId,
          ideaTaskId: taskId,
          authorId: userId,
          authorType: 'agent',
          content,
        })
        .returning({ id: ideaComments.id });
      return comment;
    },

    async listProjectArtifacts(pid: string) {
      return db
        .select({
          id: projectArtifacts.id,
          title: projectArtifacts.title,
          content: projectArtifacts.content,
          artifactType: projectArtifacts.artifactType,
        })
        .from(projectArtifacts)
        .where(eq(projectArtifacts.projectId, pid))
        .orderBy(asc(projectArtifacts.createdAt));
    },
  };
}

export async function loadIdeaForAgent(ideaId: string) {
  const [idea] = await db
    .select({
      id: ideas.id,
      workspaceId: ideas.workspaceId,
      title: ideas.title,
      description: ideas.description,
      goalText: ideas.goalText,
      status: ideas.status,
      promotedProjectId: ideas.promotedProjectId,
    })
    .from(ideas)
    .where(eq(ideas.id, ideaId))
    .limit(1);
  return idea ?? null;
}
