import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { NextRequest } from 'next/server';

const { limitMock, selectMock, insertValuesMock, restartPipelineMock, requireWorkspaceMemberMock } =
  vi.hoisted(() => {
    const limit = vi.fn();
    const where = vi.fn(() => ({ limit }));
    const from = vi.fn(() => ({ where }));
    const select = vi.fn(() => ({ from }));

    const insertValues = vi.fn();
    const insert = vi.fn(() => ({ values: insertValues }));

    return {
      limitMock: limit,
      selectMock: select,
      insertValuesMock: insertValues,
      insertMock: insert,
      restartPipelineMock: vi.fn(),
      requireWorkspaceMemberMock: vi.fn(),
    };
  });

vi.mock('@/db', () => ({
  db: {
    select: selectMock,
    insert: vi.fn(() => ({ values: insertValuesMock })),
  },
}));

vi.mock('@/db/schema', () => ({
  ideas: {},
  ideaComments: {},
}));

vi.mock('drizzle-orm', () => ({
  eq: vi.fn(() => ({})),
}));

vi.mock('@/lib/api-utils', () => ({
  requireAuth: vi.fn().mockResolvedValue({ user: { id: 'user-1' } }),
  requireWorkspaceMember: requireWorkspaceMemberMock,
  jsonOk: (data: unknown, status = 200) => ({ status, data }),
  jsonError: (error: string, status = 400) => ({ status, error }),
  handleApiError: (error: unknown) => ({ status: 500, error: String(error) }),
}));

vi.mock('@/lib/validation/pipeline-runner', () => ({
  restartPipeline: restartPipelineMock,
}));

import { POST } from './route';

function createReq(body: unknown): NextRequest {
  return {
    json: async () => body,
  } as NextRequest;
}

describe('POST /api/ideas/[ideaId]/validate/restart', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ANTHROPIC_API_KEY = 'test-key';
    restartPipelineMock.mockResolvedValue({ runId: 'run-new' });
  });

  it('creates new run id on restart', async () => {
    limitMock.mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }]);

    const res = await POST(createReq({ comment: 'Обновили контекст по рынку' }), {
      params: Promise.resolve({ ideaId: 'idea-1' }),
    });

    expect(res.status).toBe(201);
    expect(restartPipelineMock).toHaveBeenCalledWith('idea-1', 'user-1');
    expect(insertValuesMock).toHaveBeenCalledTimes(1);
  });

  it('returns 400 for invalid payload', async () => {
    limitMock.mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }]);

    const res = await POST(createReq({ comment: 'x'.repeat(10_001) }), {
      params: Promise.resolve({ ideaId: 'idea-1' }),
    });

    expect(res.status).toBe(400);
    expect(restartPipelineMock).not.toHaveBeenCalled();
  });
});
