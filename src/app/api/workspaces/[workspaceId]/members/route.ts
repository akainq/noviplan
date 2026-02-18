import { NextRequest } from 'next/server';
import { db } from '@/db';
import { workspaceMembers, users } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { addMemberSchema } from '@/lib/validators';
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

    const members = await db
      .select({
        id: workspaceMembers.id,
        role: workspaceMembers.role,
        joinedAt: workspaceMembers.joinedAt,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(eq(workspaceMembers.workspaceId, workspaceId));

    return jsonOk(members);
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
    const parsed = addMemberSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    if (!user) return jsonError('Пользователь не найден', 404);

    const [existing] = await db
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, user.id),
        ),
      )
      .limit(1);

    if (existing) return jsonError('Пользователь уже участник', 409);

    const [member] = await db
      .insert(workspaceMembers)
      .values({
        workspaceId,
        userId: user.id,
        role: parsed.data.role,
      })
      .returning();

    return jsonOk(member, 201);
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
    const userId = searchParams.get('userId');
    if (!userId) return jsonError('userId обязателен', 400);

    if (userId === session.user.id) {
      return jsonError('Нельзя удалить себя', 400);
    }

    await db
      .delete(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, userId),
        ),
      );

    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
