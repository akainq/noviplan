import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { workspaceMembers } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { getRequestLocale } from '@/lib/i18n/server';

export function jsonError(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function jsonOk<T>(data: T, status: number = 200) {
  return NextResponse.json(data, { status });
}

export async function getSession() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return session;
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) throw new AuthError();
  return session;
}

export async function requireWorkspaceMember(workspaceId: string, userId: string) {
  const [member] = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId),
      ),
    )
    .limit(1);

  if (!member) throw new ForbiddenError();
  return member;
}

export async function requireWorkspaceOwner(workspaceId: string, userId: string) {
  const member = await requireWorkspaceMember(workspaceId, userId);
  if (member.role !== 'owner') throw new ForbiddenError();
  return member;
}

export class AuthError extends Error {
  constructor() {
    super('Unauthorized');
  }
}

export class ForbiddenError extends Error {
  constructor() {
    super('Forbidden');
  }
}

export async function handleApiError(error: unknown) {
  const locale = await getRequestLocale();
  const isEn = locale === 'en';

  if (error instanceof AuthError) {
    return jsonError(isEn ? 'Unauthorized' : 'Не авторизован', 401);
  }
  if (error instanceof ForbiddenError) {
    return jsonError(isEn ? 'Access denied' : 'Нет доступа', 403);
  }
  console.error('API Error:', error);
  return jsonError(isEn ? 'Internal server error' : 'Внутренняя ошибка сервера', 500);
}
