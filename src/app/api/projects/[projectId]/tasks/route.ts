import { NextRequest } from 'next/server';
import { db } from '@/db';
import { serializeEstimateValue } from '@/db/config';
import { tasks, projects, users, taskTags, tags, columns } from '@/db/schema';
import { eq, and, isNull, asc, sql, inArray } from 'drizzle-orm';
import { createTaskSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { isValidSkillId } from '@/lib/agents/registry';
import { runProjectAgentTask } from '@/lib/agents/gateway';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const { searchParams } = new URL(req.url);
    const sprintId = searchParams.get('sprintId');
    const columnId = searchParams.get('columnId');
    const assigneeId = searchParams.get('assigneeId');

    const conditions = [eq(tasks.projectId, projectId)];

    if (sprintId === 'backlog') {
      conditions.push(isNull(tasks.sprintId));
    } else if (sprintId) {
      conditions.push(eq(tasks.sprintId, sprintId));
    }

    if (columnId) {
      conditions.push(eq(tasks.columnId, columnId));
    }

    if (assigneeId) {
      conditions.push(eq(tasks.assigneeId, assigneeId));
    }

    const result = await db
      .select({
        id: tasks.id,
        number: tasks.number,
        slug: tasks.slug,
        projectId: tasks.projectId,
        columnId: tasks.columnId,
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
        executorType: tasks.executorType,
        agentSkillId: tasks.agentSkillId,
        agentStatus: tasks.agentStatus,
        agentResult: tasks.agentResult,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
        assignee: {
          id: users.id,
          name: users.name,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(tasks)
      .leftJoin(users, eq(tasks.assigneeId, users.id))
      .where(and(...conditions))
      .orderBy(asc(tasks.position));

    // Load tags for all returned tasks
    const taskIds = result.map((t) => t.id);
    const tagMap: Record<string, { id: string; name: string; color: string | null }[]> = {};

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

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      console.error('Task validation failed:', JSON.stringify(parsed.error.issues));
      return jsonError('Некорректные данные', 400);
    }

    const { tagIds, estimateValue, executorType, agentSkillId, ...taskData } = parsed.data;

    if (executorType === 'agent') {
      if (!agentSkillId || !isValidSkillId(agentSkillId)) {
        return jsonError('Некорректный agentSkillId', 400);
      }
    }

    const maxPos = await db
      .select({ max: sql<number>`coalesce(max(${tasks.position}), -1)` })
      .from(tasks)
      .where(and(eq(tasks.projectId, projectId), eq(tasks.columnId, taskData.columnId)));

    // Check if target column is in_progress to auto-start timer
    const [targetCol] = await db
      .select()
      .from(columns)
      .where(eq(columns.id, taskData.columnId))
      .limit(1);

    const isInProgress = targetCol?.columnType === 'in_progress';

    // Auto-increment task number
    const [updatedProject] = await db
      .update(projects)
      .set({ taskCounter: sql`${projects.taskCounter} + 1` })
      .where(eq(projects.id, projectId))
      .returning({ taskCounter: projects.taskCounter, prefix: projects.prefix });

    const taskNumber = updatedProject.taskCounter;
    const taskSlug = `${updatedProject.prefix}-${taskNumber}`;

    const isAgent = executorType === 'agent';

    const [task] = await db
      .insert(tasks)
      .values({
        ...taskData,
        estimateValue: serializeEstimateValue(estimateValue),
        projectId,
        number: taskNumber,
        slug: taskSlug,
        position: (maxPos[0]?.max ?? -1) + 1,
        isTimerRunning: isInProgress,
        timerStartedAt: isInProgress ? new Date() : null,
        executorType: executorType ?? 'human',
        agentSkillId: isAgent ? agentSkillId : null,
        agentStatus: isAgent ? 'queued' : null,
      })
      .returning();

    if (tagIds && tagIds.length > 0) {
      await db.insert(taskTags).values(
        tagIds.map((tagId) => ({ taskId: task.id, tagId })),
      );
    }

    if (isAgent && agentSkillId) {
      runProjectAgentTask({
        taskId: task.id,
        projectId,
        userId: session.user.id,
        skillId: agentSkillId,
        taskTitle: task.title,
        taskDescription: task.description ?? null,
      }).catch(() => {});
    }

    return jsonOk(task, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
