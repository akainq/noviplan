import { NextRequest, NextResponse } from 'next/server';
import { authenticateMcpToken } from '@/lib/mcp-auth';
import { isAcpEnabled } from '@/lib/acp/config';
import { getAcpAgent } from '@/lib/acp/agent-registry';
import type { AcpError } from '@/lib/acp/types';

function extractBearerToken(header: string | null) {
  if (!header) return null;
  const [kind, token] = header.split(' ');
  if (kind?.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

function acpError(code: AcpError['code'], message: string, status: number) {
  return NextResponse.json({ code, message } satisfies AcpError, { status });
}

type Params = { params: Promise<{ name: string }> };

export async function GET(req: NextRequest, { params }: Params) {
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

  const { name } = await params;
  const agent = getAcpAgent(name);
  if (!agent) {
    return acpError('not_found', `Agent "${name}" not found`, 404);
  }

  return NextResponse.json(agent);
}
