import { NextRequest } from 'next/server';
import { db } from '@/db';
import { agentConfigs } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import {
  requireAuth,
  requireWorkspaceOwner,
  jsonOk,
  jsonError,
  handleApiError,
} from '@/lib/api-utils';

type Params = { params: Promise<{ workspaceId: string; agentId: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId, agentId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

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

    if (config.sourceType === 'acp') {
      if (!config.acpEndpoint) {
        return jsonOk({ success: false, error: 'No ACP endpoint configured' });
      }
      try {
        const res = await fetch(`${config.acpEndpoint}/agents`, {
          headers: config.acpToken
            ? { Authorization: `Bearer ${config.acpToken}` }
            : {},
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) {
          return jsonOk({
            success: false,
            error: `ACP server returned ${res.status}`,
          });
        }
        const agents = await res.json();
        return jsonOk({ success: true, agents });
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Connection failed';
        return jsonOk({ success: false, error: message });
      }
    }

    if (config.sourceType === 'github') {
      if (!config.githubRepo) {
        return jsonOk({ success: false, error: 'No GitHub repo configured' });
      }
      try {
        const res = await fetch(
          `https://api.github.com/repos/${config.githubRepo}`,
          { signal: AbortSignal.timeout(10_000) },
        );
        if (!res.ok) {
          return jsonOk({
            success: false,
            error: `GitHub returned ${res.status}`,
          });
        }
        const repo = await res.json();
        return jsonOk({
          success: true,
          repo: { name: repo.full_name, description: repo.description },
        });
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'Connection failed';
        return jsonOk({ success: false, error: message });
      }
    }

    return jsonOk({ success: true, message: 'Builtin agent is always available' });
  } catch (error) {
    return handleApiError(error);
  }
}
