import { NextRequest, NextResponse } from 'next/server';
import { authenticateMcpToken } from '@/lib/mcp-auth';
import { isAcpEnabled } from '@/lib/acp/config';
import { cancelRun } from '@/lib/acp/run-store';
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

type Params = { params: Promise<{ runId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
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

  const { runId } = await params;
  const run = cancelRun(runId);
  if (!run) {
    return acpError('not_found', `Run "${runId}" not found`, 404);
  }

  return NextResponse.json(run, { status: 202 });
}
