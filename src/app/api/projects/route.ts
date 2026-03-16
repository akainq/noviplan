import { NextRequest } from 'next/server';
import { db } from '@/db';
import { projects, columns } from '@/db/schema';
import { eq, and, like } from 'drizzle-orm';
import { createProjectSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');
    if (!workspaceId) return jsonError('workspaceId обязателен', 400);

    await requireWorkspaceMember(workspaceId, session.user.id);

    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    let { prefix } = parsed.data;
    const { ...rest } = parsed.data;

    if (!prefix) {
      // Auto-generate: PRJ, PRJ1, PRJ2, ...
      const base = 'PRJ';
      const existing = await db
        .select({ prefix: projects.prefix })
        .from(projects)
        .where(and(eq(projects.workspaceId, workspaceId), like(projects.prefix, `${base}%`)));

      const taken = new Set(existing.map((p) => p.prefix));
      if (!taken.has(base)) {
        prefix = base;
      } else {
        let i = 1;
        while (taken.has(`${base}${i}`)) i++;
        prefix = `${base}${i}`;
      }
    } else {
      // Check uniqueness of user-provided prefix
      const [dup] = await db
        .select({ id: projects.id })
        .from(projects)
        .where(and(eq(projects.workspaceId, workspaceId), eq(projects.prefix, prefix)))
        .limit(1);

      if (dup) {
        return jsonError(`Префикс "${prefix}" уже используется в этом workspace`, 409);
      }
    }

    const [project] = await db
      .insert(projects)
      .values({ ...rest, prefix, workspaceId })
      .returning();

    // Create default columns
    const defaultColumns: { name: string; color: string; position: number; columnType: 'todo' | 'in_progress' | 'done' }[] = [
      { name: 'К выполнению', color: '#6B7280', position: 0, columnType: 'todo' },
      { name: 'В работе', color: '#3B82F6', position: 1, columnType: 'in_progress' },
      { name: 'Готово', color: '#10B981', position: 2, columnType: 'done' },
    ];

    await db.insert(columns).values(
      defaultColumns.map((col) => ({
        ...col,
        projectId: project.id,
      })),
    );

    return jsonOk(project, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
