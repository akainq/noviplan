import { NextRequest } from 'next/server';
import { db } from '@/db';
import { agentConfigs } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { updateAgentConfigSchema } from '@/lib/validators';
import {
  requireAuth,
  requireWorkspaceMember,
  requireWorkspaceOwner,
  jsonOk,
  jsonError,
  handleApiError,
} from '@/lib/api-utils';

type Params = { params: Promise<{ workspaceId: string; agentId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId, agentId } = await params;
    await requireWorkspaceMember(workspaceId, session.user.id);

    const [config] = await db
      .select()
      .from(agentConfigs)
      .where(
        and(
          eq(agentConfigs.id, agentId),
          eq(agentConfigs.workspaceId, workspaceId),
        ),
      )
      .limit(1);

    if (!config) return jsonError('Agent config not found', 404);
    return jsonOk(config);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId, agentId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const body = await req.json();
    const parsed = updateAgentConfigSchema.safeParse(body);
    if (!parsed.success) return jsonError('Invalid data', 400);

    const [updated] = await db
      .update(agentConfigs)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(
        and(
          eq(agentConfigs.id, agentId),
          eq(agentConfigs.workspaceId, workspaceId),
        ),
      )
      .returning();

    if (!updated) return jsonError('Agent config not found', 404);
    return jsonOk(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId, agentId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const [deleted] = await db
      .delete(agentConfigs)
      .where(
        and(
          eq(agentConfigs.id, agentId),
          eq(agentConfigs.workspaceId, workspaceId),
        ),
      )
      .returning();

    if (!deleted) return jsonError('Agent config not found', 404);
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
