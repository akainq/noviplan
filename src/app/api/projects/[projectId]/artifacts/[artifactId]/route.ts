import { NextRequest } from 'next/server';
import { db } from '@/db';
import { projects, projectArtifacts, users } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { updateProjectArtifactSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string; artifactId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, artifactId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const [artifact] = await db
      .select({
        id: projectArtifacts.id,
        projectId: projectArtifacts.projectId,
        title: projectArtifacts.title,
        content: projectArtifacts.content,
        artifactType: projectArtifacts.artifactType,
        sourceType: projectArtifacts.sourceType,
        sourceId: projectArtifacts.sourceId,
        authorType: projectArtifacts.authorType,
        authorId: projectArtifacts.authorId,
        createdAt: projectArtifacts.createdAt,
        updatedAt: projectArtifacts.updatedAt,
        author: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(projectArtifacts)
      .leftJoin(users, eq(projectArtifacts.authorId, users.id))
      .where(and(eq(projectArtifacts.id, artifactId), eq(projectArtifacts.projectId, projectId)))
      .limit(1);

    if (!artifact) return jsonError('Артефакт не найден', 404);
    return jsonOk(artifact);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, artifactId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateProjectArtifactSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [updated] = await db
      .update(projectArtifacts)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(projectArtifacts.id, artifactId), eq(projectArtifacts.projectId, projectId)))
      .returning();

    if (!updated) return jsonError('Артефакт не найден', 404);
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, artifactId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    await db
      .delete(projectArtifacts)
      .where(and(eq(projectArtifacts.id, artifactId), eq(projectArtifacts.projectId, projectId)));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
