import { NextRequest } from 'next/server';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { workspaceEnvVars } from '@/db/schema';
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireAuth,
  requireWorkspaceMember,
  requireWorkspaceOwner,
} from '@/lib/api-utils';
import { upsertWorkspaceEnvVarSchema } from '@/lib/validators';
import { getRequestLocale } from '@/lib/i18n/server';
import { maskEnvValue, RESERVED_WORKSPACE_ENV_KEYS } from '@/lib/workspace-env';

type Params = { params: Promise<{ workspaceId: string }> };

function toErrorMessage(isEn: boolean, ruMessage: string, enMessage: string) {
  return isEn ? enMessage : ruMessage;
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceMember(workspaceId, session.user.id);

    const vars = await db
      .select({
        id: workspaceEnvVars.id,
        key: workspaceEnvVars.key,
        value: workspaceEnvVars.value,
        createdAt: workspaceEnvVars.createdAt,
        updatedAt: workspaceEnvVars.updatedAt,
      })
      .from(workspaceEnvVars)
      .where(eq(workspaceEnvVars.workspaceId, workspaceId))
      .orderBy(asc(workspaceEnvVars.key));

    return jsonOk(
      vars.map((item) => ({
        id: item.id,
        key: item.key,
        valueMasked: maskEnvValue(item.value),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const locale = await getRequestLocale();
    const isEn = locale === 'en';
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const body = await req.json();
    const parsed = upsertWorkspaceEnvVarSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        toErrorMessage(isEn, 'Некорректные данные', 'Invalid data'),
        400,
      );
    }

    const normalizedKey = parsed.data.key.trim().toUpperCase();
    if (RESERVED_WORKSPACE_ENV_KEYS.has(normalizedKey)) {
      return jsonError(
        toErrorMessage(
          isEn,
          `Ключ ${normalizedKey} зарезервирован системой`,
          `Key ${normalizedKey} is reserved by the system`,
        ),
        400,
      );
    }

    const value = parsed.data.value.trim();
    if (!value) {
      return jsonError(
        toErrorMessage(isEn, 'Значение не может быть пустым', 'Value must not be empty'),
        400,
      );
    }

    const [saved] = await db
      .insert(workspaceEnvVars)
      .values({
        workspaceId,
        key: normalizedKey,
        value,
      })
      .onConflictDoUpdate({
        target: [workspaceEnvVars.workspaceId, workspaceEnvVars.key],
        set: {
          value,
          updatedAt: new Date(),
        },
      })
      .returning({
        id: workspaceEnvVars.id,
        key: workspaceEnvVars.key,
        createdAt: workspaceEnvVars.createdAt,
        updatedAt: workspaceEnvVars.updatedAt,
      });

    return jsonOk(
      {
        ...saved,
        valueMasked: maskEnvValue(value),
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const locale = await getRequestLocale();
    const isEn = locale === 'en';
    const session = await requireAuth();
    const { workspaceId } = await params;
    await requireWorkspaceOwner(workspaceId, session.user.id);

    const { searchParams } = new URL(req.url);
    const key = (searchParams.get('key') ?? '').trim().toUpperCase();
    if (!key) {
      return jsonError(
        toErrorMessage(isEn, 'Параметр key обязателен', 'key query param is required'),
        400,
      );
    }

    await db
      .delete(workspaceEnvVars)
      .where(and(eq(workspaceEnvVars.workspaceId, workspaceId), eq(workspaceEnvVars.key, key)));

    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
