import { NextRequest } from 'next/server';
import { db } from '@/db';
import { workspaces, workspaceMembers } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { createWorkspaceSchema } from '@/lib/validators';
import { requireAuth, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { getRequestLocale } from '@/lib/i18n/server';

export async function GET() {
  try {
    const session = await requireAuth();

    const result = await db
      .select({
        id: workspaces.id,
        name: workspaces.name,
        slug: workspaces.slug,
        createdAt: workspaces.createdAt,
        role: workspaceMembers.role,
      })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(eq(workspaceMembers.userId, session.user.id));

    return jsonOk(result);
  } catch (error) {
    return await handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const locale = await getRequestLocale();
    const isEn = locale === 'en';
    const session = await requireAuth();
    const body = await req.json();
    const parsed = createWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(isEn ? 'Invalid data' : 'Некорректные данные', 400);
    }

    const { name, slug } = parsed.data;

    const [existing] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.slug, slug))
      .limit(1);

    if (existing) {
      return jsonError(
        isEn ? 'Workspace with this slug already exists' : 'Workspace с таким slug уже существует',
        409,
      );
    }

    const [workspace] = await db.insert(workspaces).values({ name, slug }).returning();

    await db.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: session.user.id,
      role: 'owner',
    });

    return jsonOk(workspace, 201);
  } catch (error) {
    return await handleApiError(error);
  }
}
