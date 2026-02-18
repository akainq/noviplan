import { NextRequest } from 'next/server';
import { db } from '@/db';
import { workspaceInvites } from '@/db/schema';
import { eq, and, gt } from 'drizzle-orm';
import { requireAuth, requireWorkspaceOwner, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import crypto from 'crypto';

type Params = { params: Promise<{ workspaceId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const invites = await db
      .select()
      .from(workspaceInvites)
      .where(
        and(
          eq(workspaceInvites.workspaceId, workspaceId),
          gt(workspaceInvites.expiresAt, new Date()),
        ),
      );

    return jsonOk(invites);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const body = await req.json().catch(() => ({}));
    const singleUse = body.singleUse ?? false;
    const expiresInDays = body.expiresInDays ?? 7;

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);

    const [invite] = await db
      .insert(workspaceInvites)
      .values({
        workspaceId,
        createdBy: session.user.id,
        token,
        expiresAt,
        singleUse,
      })
      .returning();

    return jsonOk(invite, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const { searchParams } = new URL(req.url);
    const inviteId = searchParams.get('inviteId');
    if (!inviteId) return jsonError('inviteId обязателен', 400);

    await db
      .delete(workspaceInvites)
      .where(
        and(
          eq(workspaceInvites.id, inviteId),
          eq(workspaceInvites.workspaceId, workspaceId),
        ),
      );

    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
