import { NextRequest } from 'next/server';
import { handleApiError, jsonOk, requireAuth } from '@/lib/api-utils';
import { getActiveMcpToken, issueMcpToken, revokeMcpTokens } from '@/lib/mcp-auth';

export async function GET() {
  try {
    const session = await requireAuth();
    const token = await getActiveMcpToken(session.user.id);

    return jsonOk({
      enabled: !!token,
      token: token ?? null,
    });
  } catch (error) {
    return await handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json().catch(() => ({}));
    const shouldRotate = body.rotate ?? true;

    if (!shouldRotate) {
      const existing = await getActiveMcpToken(session.user.id);
      return jsonOk({
        created: false,
        token: null,
        tokenHint: existing?.tokenHint ?? null,
      });
    }

    const result = await issueMcpToken(session.user.id);
    return jsonOk(
      {
        created: true,
        token: result.token,
        tokenHint: result.tokenHint,
      },
      201,
    );
  } catch (error) {
    return await handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const session = await requireAuth();
    await revokeMcpTokens(session.user.id);
    return jsonOk({ success: true });
  } catch (error) {
    return await handleApiError(error);
  }
}
