import { NextRequest, NextResponse } from 'next/server';
import { and, asc, eq, inArray, like, sql } from 'drizzle-orm';
import { db } from '@/db';
import { authenticateMcpToken } from '@/lib/mcp-auth';
import {
  columns,
  projects,
  sprints,
  taskTags,
  tasks,
  users,
  workspaceMembers,
  workspaces,
} from '@/db/schema';
import { serializeEstimateValue } from '@/db/config';
import {
  createProjectSchema,
  createSprintSchema,
  createTaskSchema,
  updateSprintSchema,
  updateTaskSchema,
} from '@/lib/validators';

type JsonRpcId = string | number | null;

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: JsonRpcId;
  method: string;
  params?: unknown;
}

function rpcResult(id: JsonRpcId, result: unknown) {
  return NextResponse.json({
    jsonrpc: '2.0',
    id,
    result,
  });
}

function rpcError(id: JsonRpcId, code: number, message: string) {
  return NextResponse.json({
    jsonrpc: '2.0',
    id,
    error: { code, message },
  });
}

function extractBearerToken(header: string | null) {
  if (!header) return null;
  const [kind, token] = header.split(' ');
  if (kind?.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

function asTextContent(payload: unknown) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
  };
}

async function listAccessibleWorkspaces(userId: string) {
  return db
    .select({
      id: workspaces.id,
      slug: workspaces.slug,
      name: workspaces.name,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId))
    .orderBy(asc(workspaces.name));
}

async function hasProjectAccess(userId: string, projectId: string) {
  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .innerJoin(
      workspaceMembers,
      and(
        eq(workspaceMembers.workspaceId, projects.workspaceId),
        eq(workspaceMembers.userId, userId),
      ),
    )
    .where(eq(projects.id, projectId))
    .limit(1);

  return !!project;
}

async function workspaceIdFromArgs(
  userId: string,
  args: Record<string, unknown>,
): Promise<string | null> {
  const workspaceId = typeof args.workspaceId === 'string' ? args.workspaceId : '';
  const workspaceSlug =
    typeof args.workspaceSlug === 'string' ? args.workspaceSlug : '';

  const workspaceList = await listAccessibleWorkspaces(userId);

  if (workspaceId) {
    return workspaceList.find((workspace) => workspace.id === workspaceId)?.id ?? null;
  }

  if (workspaceSlug) {
    return workspaceList.find((workspace) => workspace.slug === workspaceSlug)?.id ?? null;
  }

  return null;
}

export async function POST(req: NextRequest) {
  const rawBody = (await req.json().catch(() => null)) as JsonRpcRequest | null;
  const rpcId = rawBody?.id ?? null;

  if (!rawBody || rawBody.jsonrpc !== '2.0' || !rawBody.method) {
    return rpcError(rpcId, -32600, 'Invalid Request');
  }

  const token = extractBearerToken(req.headers.get('authorization'));
  if (!token) {
    return NextResponse.json({ error: 'Missing bearer token' }, { status: 401 });
  }

  const userId = await authenticateMcpToken(token);
  if (!userId) {
    return NextResponse.json({ error: 'Invalid MCP token' }, { status: 401 });
  }

  if (rawBody.method === 'initialize') {
    return rpcResult(rpcId, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: {
        name: 'neoplanner-mcp',
        version: '0.1.0',
      },
    });
  }

  if (rawBody.method === 'notifications/initialized') {
    return rpcResult(rpcId, {});
  }

  if (rawBody.method === 'tools/list') {
    return rpcResult(rpcId, {
      tools: [
        {
          name: 'get_profile',
          description: 'Get current user profile',
          inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
        },
        {
          name: 'list_workspaces',
          description: 'List workspaces available to the current account',
          inputSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
        },
        {
          name: 'list_projects',
          description: 'List projects for accessible workspaces',
          inputSchema: {
            type: 'object',
            properties: {
              workspaceSlug: { type: 'string' },
            },
            additionalProperties: false,
          },
        },
        {
          name: 'list_tasks',
          description: 'List tasks for accessible projects',
          inputSchema: {
            type: 'object',
            properties: {
              workspaceSlug: { type: 'string' },
              projectId: { type: 'string' },
              limit: { type: 'number' },
            },
            additionalProperties: false,
          },
        },
        {
          name: 'list_sprints',
          description: 'List sprints for accessible projects',
          inputSchema: {
            type: 'object',
            properties: {
              workspaceSlug: { type: 'string' },
              projectId: { type: 'string' },
            },
            additionalProperties: false,
          },
        },
        {
          name: 'list_columns',
          description: 'List columns for an accessible project',
          inputSchema: {
            type: 'object',
            properties: {
              projectId: { type: 'string' },
            },
            required: ['projectId'],
            additionalProperties: false,
          },
        },
        {
          name: 'update_task',
          description: 'Update a task by id',
          inputSchema: {
            type: 'object',
            properties: {
              taskId: { type: 'string' },
              title: { type: 'string' },
              description: { type: 'string' },
              assigneeId: { type: 'string' },
              priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
              deadline: { type: 'string' },
              sprintId: { type: 'string' },
              estimateValue: { type: ['number', 'string'] },
              estimateUnit: {
                type: 'string',
                enum: ['hours', 'days', 'weeks', 'months', 'story_points'],
              },
              tagIds: { type: 'array', items: { type: 'string' } },
              columnId: { type: 'string' },
            },
            required: ['taskId'],
            additionalProperties: false,
          },
        },
        {
          name: 'update_sprint',
          description: 'Update a sprint by id',
          inputSchema: {
            type: 'object',
            properties: {
              sprintId: { type: 'string' },
              name: { type: 'string' },
              goal: { type: 'string' },
              status: { type: 'string', enum: ['planning', 'active', 'completed'] },
              startDate: { type: 'string' },
              endDate: { type: 'string' },
            },
            required: ['sprintId'],
            additionalProperties: false,
          },
        },
        {
          name: 'create_project',
          description: 'Create a project in an accessible workspace',
          inputSchema: {
            type: 'object',
            properties: {
              workspaceId: { type: 'string' },
              workspaceSlug: { type: 'string' },
              name: { type: 'string' },
              prefix: { type: 'string' },
              description: { type: 'string' },
            },
            required: ['name'],
            additionalProperties: false,
          },
        },
        {
          name: 'create_task',
          description: 'Create a task in an accessible project',
          inputSchema: {
            type: 'object',
            properties: {
              projectId: { type: 'string' },
              title: { type: 'string' },
              description: { type: 'string' },
              columnId: { type: 'string' },
              sprintId: { type: 'string' },
              assigneeId: { type: 'string' },
              priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
              deadline: { type: 'string' },
              estimateValue: { type: ['number', 'string'] },
              estimateUnit: {
                type: 'string',
                enum: ['hours', 'days', 'weeks', 'months', 'story_points'],
              },
              tagIds: { type: 'array', items: { type: 'string' } },
            },
            required: ['projectId', 'title', 'columnId'],
            additionalProperties: false,
          },
        },
        {
          name: 'create_sprint',
          description: 'Create a sprint in an accessible project',
          inputSchema: {
            type: 'object',
            properties: {
              projectId: { type: 'string' },
              name: { type: 'string' },
              goal: { type: 'string' },
              startDate: { type: 'string' },
              endDate: { type: 'string' },
            },
            required: ['projectId', 'name'],
            additionalProperties: false,
          },
        },
      ],
    });
  }

  if (rawBody.method !== 'tools/call') {
    return rpcError(rpcId, -32601, 'Method not found');
  }

  const params = (rawBody.params ?? {}) as {
    name?: string;
    arguments?: Record<string, unknown>;
  };

  const toolName = params.name;
  const args = params.arguments ?? {};

  if (!toolName) {
    return rpcError(rpcId, -32602, 'Missing tool name');
  }

  if (toolName === 'get_profile') {
    const [profile] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return rpcResult(rpcId, asTextContent(profile ?? null));
  }

  if (toolName === 'list_workspaces') {
    const workspaceList = await listAccessibleWorkspaces(userId);
    return rpcResult(rpcId, asTextContent(workspaceList));
  }

  if (toolName === 'list_projects') {
    const workspaceSlug =
      typeof args.workspaceSlug === 'string' ? args.workspaceSlug : undefined;
    const workspaceList = await listAccessibleWorkspaces(userId);
    const allowedWorkspaceIds = workspaceList
      .filter((workspace) =>
        workspaceSlug ? workspace.slug === workspaceSlug : true,
      )
      .map((workspace) => workspace.id);

    if (allowedWorkspaceIds.length === 0) {
      return rpcResult(rpcId, asTextContent([]));
    }

    const projectList = await db
      .select({
        id: projects.id,
        workspaceId: projects.workspaceId,
        name: projects.name,
        prefix: projects.prefix,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
      })
      .from(projects)
      .where(inArray(projects.workspaceId, allowedWorkspaceIds))
      .orderBy(asc(projects.name));

    return rpcResult(rpcId, asTextContent(projectList));
  }

  if (toolName === 'list_tasks') {
    const workspaceSlug =
      typeof args.workspaceSlug === 'string' ? args.workspaceSlug : undefined;
    const projectId =
      typeof args.projectId === 'string' ? args.projectId : undefined;
    const limitArg = typeof args.limit === 'number' ? args.limit : 30;
    const limit = Math.max(1, Math.min(100, Math.floor(limitArg)));

    const workspaceList = await listAccessibleWorkspaces(userId);
    const allowedWorkspaceIds = workspaceList
      .filter((workspace) =>
        workspaceSlug ? workspace.slug === workspaceSlug : true,
      )
      .map((workspace) => workspace.id);

    if (allowedWorkspaceIds.length === 0) {
      return rpcResult(rpcId, asTextContent([]));
    }

    const allowedProjects = await db
      .select({
        id: projects.id,
        workspaceId: projects.workspaceId,
      })
      .from(projects)
      .where(inArray(projects.workspaceId, allowedWorkspaceIds));

    const allowedProjectIds = allowedProjects
      .filter((project) => (projectId ? project.id === projectId : true))
      .map((project) => project.id);

    if (allowedProjectIds.length === 0) {
      return rpcResult(rpcId, asTextContent([]));
    }

    const taskList = await db
      .select({
        id: tasks.id,
        projectId: tasks.projectId,
        slug: tasks.slug,
        title: tasks.title,
        priority: tasks.priority,
        statusColumnId: tasks.columnId,
        sprintId: tasks.sprintId,
        assigneeId: tasks.assigneeId,
        deadline: tasks.deadline,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
      })
      .from(tasks)
      .where(inArray(tasks.projectId, allowedProjectIds))
      .orderBy(asc(tasks.createdAt))
      .limit(limit);

    return rpcResult(rpcId, asTextContent(taskList));
  }

  if (toolName === 'list_columns') {
    const projectId = typeof args.projectId === 'string' ? args.projectId : '';
    if (!projectId) {
      return rpcError(rpcId, -32602, 'projectId is required');
    }
    const canAccess = await hasProjectAccess(userId, projectId);
    if (!canAccess) {
      return rpcError(rpcId, -32000, 'Access denied');
    }
    const columnList = await db
      .select({
        id: columns.id,
        name: columns.name,
        position: columns.position,
        columnType: columns.columnType,
      })
      .from(columns)
      .where(eq(columns.projectId, projectId))
      .orderBy(asc(columns.position));
    return rpcResult(rpcId, asTextContent(columnList));
  }

  if (toolName === 'list_sprints') {
    const workspaceSlug =
      typeof args.workspaceSlug === 'string' ? args.workspaceSlug : undefined;
    const projectId =
      typeof args.projectId === 'string' ? args.projectId : undefined;

    const workspaceList = await listAccessibleWorkspaces(userId);
    const allowedWorkspaceIds = workspaceList
      .filter((workspace) =>
        workspaceSlug ? workspace.slug === workspaceSlug : true,
      )
      .map((workspace) => workspace.id);

    if (allowedWorkspaceIds.length === 0) {
      return rpcResult(rpcId, asTextContent([]));
    }

    const allowedProjects = await db
      .select({
        id: projects.id,
      })
      .from(projects)
      .where(inArray(projects.workspaceId, allowedWorkspaceIds));

    const allowedProjectIds = allowedProjects
      .filter((project) => (projectId ? project.id === projectId : true))
      .map((project) => project.id);

    if (allowedProjectIds.length === 0) {
      return rpcResult(rpcId, asTextContent([]));
    }

    const sprintList = await db
      .select({
        id: sprints.id,
        projectId: sprints.projectId,
        name: sprints.name,
        goal: sprints.goal,
        status: sprints.status,
        startDate: sprints.startDate,
        endDate: sprints.endDate,
        createdAt: sprints.createdAt,
      })
      .from(sprints)
      .where(inArray(sprints.projectId, allowedProjectIds))
      .orderBy(asc(sprints.createdAt));

    return rpcResult(rpcId, asTextContent(sprintList));
  }

  if (toolName === 'update_task') {
    const taskId = typeof args.taskId === 'string' ? args.taskId : '';
    if (!taskId) {
      return rpcError(rpcId, -32602, 'taskId is required');
    }

    const patchPayload = { ...args };
    delete patchPayload.taskId;
    const parsed = updateTaskSchema.safeParse(patchPayload);
    if (!parsed.success) {
      return rpcError(rpcId, -32602, 'Invalid task update payload');
    }

    const [existingTask] = await db
      .select({ id: tasks.id, projectId: tasks.projectId })
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1);

    if (!existingTask) {
      return rpcError(rpcId, -32000, 'Task not found');
    }

    const canAccess = await hasProjectAccess(userId, existingTask.projectId);
    if (!canAccess) {
      return rpcError(rpcId, -32000, 'Access denied');
    }

    const { tagIds, estimateValue, ...taskData } = parsed.data;
    if (
      Object.keys(taskData).length === 0 &&
      estimateValue === undefined &&
      tagIds === undefined
    ) {
      return rpcError(rpcId, -32602, 'No fields to update');
    }

    const [updatedTask] = await db
      .update(tasks)
      .set({
        ...taskData,
        ...(estimateValue !== undefined
          ? { estimateValue: serializeEstimateValue(estimateValue) }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, taskId))
      .returning();

    if (tagIds !== undefined) {
      await db.delete(taskTags).where(eq(taskTags.taskId, taskId));
      if (tagIds.length > 0) {
        await db.insert(taskTags).values(
          tagIds.map((tagId) => ({ taskId, tagId })),
        );
      }
    }

    return rpcResult(
      rpcId,
      asTextContent({
        updated: true,
        task: updatedTask,
      }),
    );
  }

  if (toolName === 'update_sprint') {
    const sprintId = typeof args.sprintId === 'string' ? args.sprintId : '';
    if (!sprintId) {
      return rpcError(rpcId, -32602, 'sprintId is required');
    }

    const patchPayload = { ...args };
    delete patchPayload.sprintId;
    const parsed = updateSprintSchema.safeParse(patchPayload);
    if (!parsed.success) {
      return rpcError(rpcId, -32602, 'Invalid sprint update payload');
    }

    if (Object.keys(parsed.data).length === 0) {
      return rpcError(rpcId, -32602, 'No fields to update');
    }

    const [existingSprint] = await db
      .select({ id: sprints.id, projectId: sprints.projectId })
      .from(sprints)
      .where(eq(sprints.id, sprintId))
      .limit(1);

    if (!existingSprint) {
      return rpcError(rpcId, -32000, 'Sprint not found');
    }

    const canAccess = await hasProjectAccess(userId, existingSprint.projectId);
    if (!canAccess) {
      return rpcError(rpcId, -32000, 'Access denied');
    }

    const [updatedSprint] = await db
      .update(sprints)
      .set(parsed.data)
      .where(eq(sprints.id, sprintId))
      .returning();

    return rpcResult(
      rpcId,
      asTextContent({
        updated: true,
        sprint: updatedSprint,
      }),
    );
  }

  if (toolName === 'create_project') {
    const workspaceId = await workspaceIdFromArgs(userId, args);
    if (!workspaceId) {
      return rpcError(
        rpcId,
        -32602,
        'workspaceId or workspaceSlug is required and must be accessible',
      );
    }

    const parsed = createProjectSchema.safeParse({
      name: args.name,
      prefix: args.prefix,
      description: args.description,
    });
    if (!parsed.success) {
      return rpcError(rpcId, -32602, 'Invalid project payload');
    }

    let { prefix } = parsed.data;
    const { ...rest } = parsed.data;

    if (!prefix) {
      const base = 'PRJ';
      const existing = await db
        .select({ prefix: projects.prefix })
        .from(projects)
        .where(
          and(
            eq(projects.workspaceId, workspaceId),
            like(projects.prefix, `${base}%`),
          ),
        );

      const taken = new Set(existing.map((project) => project.prefix));
      if (!taken.has(base)) {
        prefix = base;
      } else {
        let i = 1;
        while (taken.has(`${base}${i}`)) i++;
        prefix = `${base}${i}`;
      }
    } else {
      const [duplicate] = await db
        .select({ id: projects.id })
        .from(projects)
        .where(
          and(
            eq(projects.workspaceId, workspaceId),
            eq(projects.prefix, prefix),
          ),
        )
        .limit(1);

      if (duplicate) {
        return rpcError(
          rpcId,
          -32000,
          `Project prefix "${prefix}" already exists in this workspace`,
        );
      }
    }

    const [project] = await db
      .insert(projects)
      .values({ ...rest, prefix, workspaceId })
      .returning();

    await db.insert(columns).values([
      {
        projectId: project.id,
        name: 'К выполнению',
        color: '#6B7280',
        position: 0,
        columnType: 'todo',
      },
      {
        projectId: project.id,
        name: 'В работе',
        color: '#3B82F6',
        position: 1,
        columnType: 'in_progress',
      },
      {
        projectId: project.id,
        name: 'Готово',
        color: '#10B981',
        position: 2,
        columnType: 'done',
      },
    ]);

    return rpcResult(
      rpcId,
      asTextContent({
        created: true,
        project,
      }),
    );
  }

  if (toolName === 'create_task') {
    const projectId = typeof args.projectId === 'string' ? args.projectId : '';
    if (!projectId) {
      return rpcError(rpcId, -32602, 'projectId is required');
    }

    const canAccess = await hasProjectAccess(userId, projectId);
    if (!canAccess) {
      return rpcError(rpcId, -32000, 'Access denied');
    }

    const parsed = createTaskSchema.safeParse({
      title: args.title,
      description: args.description,
      columnId: args.columnId,
      sprintId: args.sprintId,
      assigneeId: args.assigneeId,
      priority: args.priority,
      deadline: args.deadline,
      estimateValue: args.estimateValue,
      estimateUnit: args.estimateUnit,
      tagIds: args.tagIds,
    });
    if (!parsed.success) {
      return rpcError(rpcId, -32602, 'Invalid task payload');
    }

    const { tagIds, estimateValue, ...taskData } = parsed.data;

    const maxPos = await db
      .select({ max: sql<number>`coalesce(max(${tasks.position}), -1)` })
      .from(tasks)
      .where(and(eq(tasks.projectId, projectId), eq(tasks.columnId, taskData.columnId)));

    const [targetCol] = await db
      .select({ columnType: columns.columnType })
      .from(columns)
      .where(eq(columns.id, taskData.columnId))
      .limit(1);

    const isInProgress = targetCol?.columnType === 'in_progress';

    const [updatedProject] = await db
      .update(projects)
      .set({ taskCounter: sql`${projects.taskCounter} + 1` })
      .where(eq(projects.id, projectId))
      .returning({
        taskCounter: projects.taskCounter,
        prefix: projects.prefix,
      });

    const taskNumber = updatedProject.taskCounter;
    const taskSlug = `${updatedProject.prefix}-${taskNumber}`;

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
      })
      .returning();

    if (tagIds && tagIds.length > 0) {
      await db.insert(taskTags).values(
        tagIds.map((tagId) => ({ taskId: task.id, tagId })),
      );
    }

    return rpcResult(
      rpcId,
      asTextContent({
        created: true,
        task,
      }),
    );
  }

  if (toolName === 'create_sprint') {
    const projectId = typeof args.projectId === 'string' ? args.projectId : '';
    if (!projectId) {
      return rpcError(rpcId, -32602, 'projectId is required');
    }

    const canAccess = await hasProjectAccess(userId, projectId);
    if (!canAccess) {
      return rpcError(rpcId, -32000, 'Access denied');
    }

    const parsed = createSprintSchema.safeParse({
      name: args.name,
      goal: args.goal,
      startDate: args.startDate,
      endDate: args.endDate,
    });
    if (!parsed.success) {
      return rpcError(rpcId, -32602, 'Invalid sprint payload');
    }

    const [sprint] = await db
      .insert(sprints)
      .values({
        ...parsed.data,
        projectId,
      })
      .returning();

    return rpcResult(
      rpcId,
      asTextContent({
        created: true,
        sprint,
      }),
    );
  }

  return rpcError(rpcId, -32601, `Unknown tool: ${toolName}`);
}
