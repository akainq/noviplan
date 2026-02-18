import { NextRequest } from 'next/server';
import { db } from '@/db';
import { statusLog, projects, users } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string; taskId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const logs = await db
      .select({
        id: statusLog.id,
        fromColumnName: statusLog.fromColumnName,
        toColumnName: statusLog.toColumnName,
        createdAt: statusLog.createdAt,
        user: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(statusLog)
      .leftJoin(users, eq(statusLog.userId, users.id))
      .where(eq(statusLog.taskId, taskId))
      .orderBy(desc(statusLog.createdAt));

    return jsonOk(logs);
  } catch (error) {
    return handleApiError(error);
  }
}
