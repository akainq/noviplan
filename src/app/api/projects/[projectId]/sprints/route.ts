import { NextRequest } from 'next/server';
import { db } from '@/db';
import { sprints, projects } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { createSprintSchema } from '@/lib/validators';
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
      .select()
      .from(sprints)
      .where(eq(sprints.projectId, projectId))
      .orderBy(desc(sprints.createdAt));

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
    const parsed = createSprintSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [sprint] = await db
      .insert(sprints)
      .values({ ...parsed.data, projectId })
      .returning();

    return jsonOk(sprint, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
