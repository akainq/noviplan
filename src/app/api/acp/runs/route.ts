import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { ideas, ideaTasks } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { authenticateMcpToken } from '@/lib/mcp-auth';
import { isAcpEnabled } from '@/lib/acp/config';
import { getAcpAgent, acpNameToSkillId } from '@/lib/acp/agent-registry';
import { createRun, awaitRun } from '@/lib/acp/run-store';
import { isValidSkillId } from '@/lib/agents/registry';
import type { AcpError, AcpRunCreateRequest } from '@/lib/acp/types';

function extractBearerToken(header: string | null) {
  if (!header) return null;
  const [kind, token] = header.split(' ');
  if (kind?.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

function acpError(code: AcpError['code'], message: string, status: number) {
  return NextResponse.json({ code, message } satisfies AcpError, { status });
}

function extractIdeaId(body: AcpRunCreateRequest): string | null {
  for (const msg of body.input) {
    for (const part of msg.parts) {
      if (part.content_type === 'application/json' && part.content) {
        try {
          const data = JSON.parse(part.content);
          if (typeof data.idea_id === 'string') return data.idea_id;
        } catch { /* skip invalid JSON parts */ }
      }
    }
  }
  return null;
}

function extractTaskDescription(body: AcpRunCreateRequest): string | null {
  for (const msg of body.input) {
    for (const part of msg.parts) {
      if (part.content_type === 'text/plain' && part.content) {
        return part.content;
      }
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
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

  const body = (await req.json().catch(() => null)) as AcpRunCreateRequest | null;
  if (!body || !body.agent_name || !body.input?.length) {
    return acpError('invalid_input', 'agent_name and input are required', 400);
  }

  const agent = getAcpAgent(body.agent_name);
  if (!agent) {
    return acpError('not_found', `Agent "${body.agent_name}" not found`, 404);
  }

  const skillId = acpNameToSkillId(body.agent_name);
  if (!isValidSkillId(skillId)) {
    return acpError('not_found', `No skill mapping for "${body.agent_name}"`, 404);
  }

  const ideaId = extractIdeaId(body);
  if (!ideaId) {
    return acpError(
      'invalid_input',
      'idea_id is required in input (as application/json part with {"idea_id": "..."})',
      400,
    );
  }

  const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
  if (!idea) {
    return acpError('not_found', `Idea "${ideaId}" not found`, 404);
  }

  const taskDescription = extractTaskDescription(body);

  const maxPos = await db
    .select({ max: sql<number>`coalesce(max(${ideaTasks.position}), -1)` })
    .from(ideaTasks)
    .where(eq(ideaTasks.ideaId, ideaId));

  const [task] = await db
    .insert(ideaTasks)
    .values({
      ideaId,
      title: `ACP: ${agent.name}`,
      description: taskDescription,
      executorType: 'agent',
      agentSkillId: skillId,
      agentStatus: 'queued',
      position: (maxPos[0]?.max ?? -1) + 1,
    })
    .returning();

  const mode = body.mode ?? 'async';

  const entry = createRun({
    agentName: body.agent_name,
    input: body.input,
    ideaId,
    taskId: task.id,
    userId,
    taskTitle: task.title,
    taskDescription,
  });

  if (mode === 'sync') {
    const run = await awaitRun(entry.run.run_id);
    return NextResponse.json(run, { status: 200 });
  }

  return NextResponse.json(entry.run, { status: 202 });
}
