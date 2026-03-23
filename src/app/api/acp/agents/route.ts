import { NextRequest, NextResponse } from 'next/server';
import { authenticateMcpToken } from '@/lib/mcp-auth';
import { isAcpEnabled } from '@/lib/acp/config';
import { listAcpAgents } from '@/lib/acp/agent-registry';
import type { AcpError, AcpAgentsListResponse } from '@/lib/acp/types';

function extractBearerToken(header: string | null) {
  if (!header) return null;
  const [kind, token] = header.split(' ');
  if (kind?.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

function acpError(code: AcpError['code'], message: string, status: number) {
  return NextResponse.json({ code, message } satisfies AcpError, { status });
}

export async function GET(req: NextRequest) {
  if (!isAcpEnabled()) {
    return acpError('not_found', 'ACP is not enabled', 404);
  }

  const token = extractBearerToken(req.headers.get('authorization'));
  if (!token) {
    return acpError('invalid_input', 'Missing bearer token', 401);
  }

  const userId = await authenticateMcpToken(token);
  if (!userId) {
    return acpError('invalid_input', 'Invalid token', 401);
  }

  const limit = Math.min(
    Math.max(parseInt(req.nextUrl.searchParams.get('limit') ?? '10', 10) || 10, 1),
    1000,
  );
  const offset = Math.max(parseInt(req.nextUrl.searchParams.get('offset') ?? '0', 10) || 0, 0);

  const allAgents = listAcpAgents();
  const agents = allAgents.slice(offset, offset + limit);

  return NextResponse.json({ agents } satisfies AcpAgentsListResponse);
}
