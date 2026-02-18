import { NextRequest } from 'next/server';
import { db } from '@/db';
import { tasks, projects, users, columns, taskTags, tags } from '@/db/schema';
import { eq, and, asc, isNull, inArray } from 'drizzle-orm';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceMember(workspaceId, session.user.id);

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    const result = await db
      .select({
        id: tasks.id,
        number: tasks.number,
        slug: tasks.slug,
        projectId: tasks.projectId,
        projectName: projects.name,
        projectPrefix: projects.prefix,
        columnId: tasks.columnId,
        columnName: columns.name,
        columnColor: columns.color,
        sprintId: tasks.sprintId,
        assigneeId: tasks.assigneeId,
        title: tasks.title,
        description: tasks.description,
        priority: tasks.priority,
        deadline: tasks.deadline,
        estimateValue: tasks.estimateValue,
        estimateUnit: tasks.estimateUnit,
        trackedSeconds: tasks.trackedSeconds,
        isTimerRunning: tasks.isTimerRunning,
        timerStartedAt: tasks.timerStartedAt,
        position: tasks.position,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
        assignee: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(tasks)
      .innerJoin(projects, eq(tasks.projectId, projects.id))
      .innerJoin(columns, eq(tasks.columnId, columns.id))
      .leftJoin(users, eq(tasks.assigneeId, users.id))
      .where(
        projectId
          ? and(eq(projects.workspaceId, workspaceId), eq(tasks.projectId, projectId))
          : eq(projects.workspaceId, workspaceId),
      )
      .orderBy(asc(tasks.createdAt));

    // Load tags for all returned tasks
    const taskIds = result.map((t) => t.id);
    let tagMap: Record<string, { id: string; name: string; color: string | null }[]> = {};

    if (taskIds.length > 0) {
      const allTags = await db
        .select({ taskId: taskTags.taskId, id: tags.id, name: tags.name, color: tags.color })
        .from(taskTags)
        .innerJoin(tags, eq(taskTags.tagId, tags.id))
        .where(inArray(taskTags.taskId, taskIds));

      for (const t of allTags) {
        if (!tagMap[t.taskId]) tagMap[t.taskId] = [];
        tagMap[t.taskId].push({ id: t.id, name: t.name, color: t.color });
      }
    }

    const withTags = result.map((t) => ({ ...t, tags: tagMap[t.id] ?? [] }));

    return jsonOk(withTags);
  } catch (error) {
    return handleApiError(error);
  }
}
