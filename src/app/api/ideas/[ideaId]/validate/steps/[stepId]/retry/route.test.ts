import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { NextRequest } from 'next/server';

const {
  limitMock,
  selectMock,
  retryRejectedStepMock,
  requireWorkspaceMemberMock,
} = vi.hoisted(() => {
  const limit = vi.fn();
  const where = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ where }));
  const select = vi.fn(() => ({ from }));

  return {
    limitMock: limit,
    whereMock: where,
    fromMock: from,
    selectMock: select,
    retryRejectedStepMock: vi.fn(),
    requireWorkspaceMemberMock: vi.fn(),
  };
});

vi.mock('@/db', () => ({
  db: {
    select: selectMock,
  },
}));

vi.mock('@/db/schema', () => ({
  ideas: {},
  validationSteps: {},
  validationRuns: {},
}));

vi.mock('drizzle-orm', () => ({
  eq: vi.fn(() => ({})),
  and: vi.fn(() => ({})),
}));

vi.mock('@/lib/api-utils', () => ({
  requireAuth: vi.fn().mockResolvedValue({ user: { id: 'user-1' } }),
  requireWorkspaceMember: requireWorkspaceMemberMock,
  jsonOk: (data: unknown, status = 200) => ({ status, data }),
  jsonError: (error: string, status = 400) => ({ status, error }),
  handleApiError: (error: unknown) => ({ status: 500, error: String(error) }),
}));

vi.mock('@/lib/validation/pipeline-runner', () => ({
  retryRejectedStep: retryRejectedStepMock,
}));

import { POST } from './route';

function createReq(body: unknown): NextRequest {
  return {
    json: async () => body,
  } as NextRequest;
}

describe('POST /api/ideas/[ideaId]/validate/steps/[stepId]/retry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    retryRejectedStepMock.mockResolvedValue(undefined);
  });

  it('retries step successfully with user feedback', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'step-1', status: 'needs_human_decision', runId: 'run-1' }])
      .mockResolvedValueOnce([{ id: 'run-1', ideaId: 'idea-1' }]);

    const res = await POST(
      createReq({ userFeedback: 'Добавь источники по сегменту B2B' }),
      { params: Promise.resolve({ ideaId: 'idea-1', stepId: 'step-1' }) },
    );

    expect(res.status).toBe(200);
    expect(retryRejectedStepMock).toHaveBeenCalledTimes(1);
    expect(retryRejectedStepMock).toHaveBeenCalledWith(
      'run-1',
      'step-1',
      'user-1',
      'Добавь источники по сегменту B2B',
    );
  });

  it('passes structured retry blocks in formatted payload', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'step-1', status: 'needs_human_decision', runId: 'run-1' }])
      .mockResolvedValueOnce([{ id: 'run-1', ideaId: 'idea-1' }]);

    const res = await POST(
      createReq({
        userFeedback: 'Доработай по данным',
        retryBlocks: [
          {
            criterion: 'segment_sizes',
            fact: '12k лабораторий в EU',
            source: 'Eurostat 2025',
          },
        ],
      }),
      { params: Promise.resolve({ ideaId: 'idea-1', stepId: 'step-1' }) },
    );

    expect(res.status).toBe(200);
    expect(retryRejectedStepMock).toHaveBeenCalledWith(
      'run-1',
      'step-1',
      'user-1',
      expect.stringContaining('Критерий: segment_sizes'),
    );
    expect(retryRejectedStepMock).toHaveBeenCalledWith(
      'run-1',
      'step-1',
      'user-1',
      expect.stringContaining('Источник: Eurostat 2025'),
    );
  });

  it('returns 400 for insufficient/invalid payload data', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'step-1', status: 'needs_human_decision', runId: 'run-1' }])
      .mockResolvedValueOnce([{ id: 'run-1', ideaId: 'idea-1' }]);

    const res = await POST(
      createReq({ userFeedback: 'x'.repeat(10001) }),
      { params: Promise.resolve({ ideaId: 'idea-1', stepId: 'step-1' }) },
    );

    expect(res.status).toBe(400);
    expect(retryRejectedStepMock).not.toHaveBeenCalled();
  });

  it('returns 400 when structured block misses required source', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'step-1', status: 'needs_human_decision', runId: 'run-1' }])
      .mockResolvedValueOnce([{ id: 'run-1', ideaId: 'idea-1' }]);

    const res = await POST(
      createReq({
        retryBlocks: [
          {
            criterion: 'segment_sizes',
            fact: 'market is 12k labs',
            source: '',
          },
        ],
      }),
      { params: Promise.resolve({ ideaId: 'idea-1', stepId: 'step-1' }) },
    );

    expect(res.status).toBe(400);
    expect(retryRejectedStepMock).not.toHaveBeenCalled();
  });

  it('returns 400 when step status is not needs_human_decision', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'step-1', status: 'running', runId: 'run-1' }]);

    const res = await POST(
      createReq({ userFeedback: 'please retry' }),
      { params: Promise.resolve({ ideaId: 'idea-1', stepId: 'step-1' }) },
    );

    expect(res.status).toBe(400);
    expect(retryRejectedStepMock).not.toHaveBeenCalled();
  });
});

