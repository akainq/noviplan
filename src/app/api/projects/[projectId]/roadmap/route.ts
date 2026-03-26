import { db } from '@/db';
import { ideas, projectRoadmaps, projects } from '@/db/schema';
import { jsonError, jsonOk, handleApiError, requireAuth, requireWorkspaceMember } from '@/lib/api-utils';
import { startRoadmapGeneration } from '@/lib/roadmaps';
import { eq } from 'drizzle-orm';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db
      .select({
        id: projects.id,
        workspaceId: projects.workspaceId,
      })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const [existing] = await db
      .select()
      .from(projectRoadmaps)
      .where(eq(projectRoadmaps.projectId, projectId))
      .limit(1);

    if (existing) {
      return jsonOk(existing);
    }

    const [sourceIdea] = await db
      .select({ id: ideas.id })
      .from(ideas)
      .where(eq(ideas.promotedProjectId, projectId))
      .limit(1);

    const [created] = await db
      .insert(projectRoadmaps)
      .values({
        projectId: project.id,
        workspaceId: project.workspaceId,
        sourceIdeaId: sourceIdea?.id ?? null,
        status: 'generating',
      })
      .onConflictDoNothing({ target: projectRoadmaps.projectId })
      .returning();

    if (sourceIdea?.id) {
      startRoadmapGeneration({
        projectId: project.id,
        workspaceId: project.workspaceId,
        ideaId: sourceIdea.id,
      });
    }

    if (created) return jsonOk(created);

    const [current] = await db
      .select()
      .from(projectRoadmaps)
      .where(eq(projectRoadmaps.projectId, projectId))
      .limit(1);

    return jsonOk(current ?? null);
  } catch (error) {
    return handleApiError(error);
  }
}
