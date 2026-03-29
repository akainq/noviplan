import { NextRequest } from 'next/server';
import { db } from '@/db';
import { projects, projectArtifacts, users } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { createProjectArtifactSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const result = await db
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
      .where(eq(projectArtifacts.projectId, projectId))
      .orderBy(asc(projectArtifacts.createdAt));

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = createProjectArtifactSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [artifact] = await db
      .insert(projectArtifacts)
      .values({
        ...parsed.data,
        projectId,
        authorId: session.user.id,
      })
      .returning();

    return jsonOk(artifact, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
