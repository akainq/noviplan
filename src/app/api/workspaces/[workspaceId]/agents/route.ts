import { NextRequest } from 'next/server';
import { db } from '@/db';
import { agentConfigs } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { createAgentConfigSchema } from '@/lib/validators';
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

    const configs = await db
      .select()
      .from(agentConfigs)
      .where(eq(agentConfigs.workspaceId, workspaceId))
      .orderBy(agentConfigs.createdAt);

    return jsonOk(configs);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const body = await req.json();
    const parsed = createAgentConfigSchema.safeParse(body);
    if (!parsed.success) return jsonError('Invalid data', 400);

    const [created] = await db
      .insert(agentConfigs)
      .values({
        workspaceId,
        ...parsed.data,
      })
      .returning();

    return jsonOk(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
