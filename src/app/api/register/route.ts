import { NextRequest } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { registerSchema } from '@/lib/validators';
import { jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { getRequestLocale } from '@/lib/i18n/server';

export async function POST(req: NextRequest) {
  try {
    const locale = await getRequestLocale();
    const isEn = locale === 'en';
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(isEn ? 'Invalid data' : 'Некорректные данные', 400);
    }

    const { name, email, password } = parsed.data;

    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return jsonError(
        isEn ? 'A user with this email already exists' : 'Пользователь с таким email уже существует',
        409,
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    console.log('[register] Hash created for:', email);

    const [user] = await db
      .insert(users)
      .values({ name, email, passwordHash })
      .returning({ id: users.id, email: users.email, name: users.name });

    console.log('[register] User created:', user.id, user.email);
    return jsonOk(user, 201);
  } catch (error) {
    console.error('[register] Error:', error);
    return await handleApiError(error);
  }
}
