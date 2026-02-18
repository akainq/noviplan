import { NextRequest } from 'next/server';
import { db } from '@/db';
import { workspaceInvites, workspaceMembers, workspaces } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ token: string }> };

// GET: check invite validity (works for logged-in users)
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { token } = await params;

    const [invite] = await db
      .select({
        id: workspaceInvites.id,
        workspaceId: workspaceInvites.workspaceId,
        expiresAt: workspaceInvites.expiresAt,
        singleUse: workspaceInvites.singleUse,
        usedAt: workspaceInvites.usedAt,
        workspace: {
          name: workspaces.name,
          slug: workspaces.slug,
        },
      })
      .from(workspaceInvites)
      .innerJoin(workspaces, eq(workspaceInvites.workspaceId, workspaces.id))
      .where(eq(workspaceInvites.token, token))
      .limit(1);

    if (!invite) return jsonError('Приглашение не найдено', 404);
    if (new Date(invite.expiresAt) < new Date()) return jsonError('Приглашение истекло', 410);
    if (invite.singleUse && invite.usedAt) return jsonError('Приглашение уже использовано', 410);

    // Check if already a member
    const [existing] = await db
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, invite.workspaceId),
          eq(workspaceMembers.userId, session.user.id),
        ),
      )
      .limit(1);

    return jsonOk({
      workspaceName: invite.workspace.name,
      workspaceSlug: invite.workspace.slug,
      alreadyMember: !!existing,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST: accept invite
export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { token } = await params;

    const [invite] = await db
      .select()
      .from(workspaceInvites)
      .where(eq(workspaceInvites.token, token))
      .limit(1);

    if (!invite) return jsonError('Приглашение не найдено', 404);
    if (new Date(invite.expiresAt) < new Date()) return jsonError('Приглашение истекло', 410);
    if (invite.singleUse && invite.usedAt) return jsonError('Приглашение уже использовано', 410);

    // Check if already a member
    const [existing] = await db
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, invite.workspaceId),
          eq(workspaceMembers.userId, session.user.id),
        ),
      )
      .limit(1);

    if (existing) {
      // Already a member, just return the workspace slug
      const [ws] = await db
        .select({ slug: workspaces.slug })
        .from(workspaces)
        .where(eq(workspaces.id, invite.workspaceId))
        .limit(1);
      return jsonOk({ slug: ws?.slug, alreadyMember: true });
    }

    // Add as member
    await db.insert(workspaceMembers).values({
      workspaceId: invite.workspaceId,
      userId: session.user.id,
      role: 'member',
    });

    // Mark invite as used (for single-use)
    if (invite.singleUse) {
      await db
        .update(workspaceInvites)
        .set({ usedAt: new Date(), usedBy: session.user.id })
        .where(eq(workspaceInvites.id, invite.id));
    }

    const [ws] = await db
      .select({ slug: workspaces.slug })
      .from(workspaces)
      .where(eq(workspaces.id, invite.workspaceId))
      .limit(1);

    return jsonOk({ slug: ws?.slug, alreadyMember: false });
  } catch (error) {
    return handleApiError(error);
  }
}
