import { NextRequest } from 'next/server';
import { db } from '@/db';
import { workspaces } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { updateWorkspaceSchema } from '@/lib/validators';
import {
  requireAuth,
  requireWorkspaceMember,
  requireWorkspaceOwner,
  jsonOk,
  jsonError,
  handleApiError,
} from '@/lib/api-utils';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceMember(workspaceId, session.user.id);

    const [workspace] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1);

    if (!workspace) return jsonError('Workspace не найден', 404);
    return jsonOk(workspace);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateWorkspaceSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [updated] = await db
      .update(workspaces)
      .set(parsed.data)
      .where(eq(workspaces.id, workspaceId))
      .returning();

    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    await db.delete(workspaces).where(eq(workspaces.id, workspaceId));
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
