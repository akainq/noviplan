import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { NextRequest } from 'next/server';

const {
  limitMock,
  selectMock,
  regenerateStepMock,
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
    regenerateStepMock: vi.fn(),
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
  regenerateStep: regenerateStepMock,
}));

import { POST } from './route';

function createReq(body: unknown): NextRequest {
  return {
    json: async () => body,
  } as NextRequest;
}

describe('POST /api/ideas/[ideaId]/validate/steps/[stepId]/regenerate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    regenerateStepMock.mockResolvedValue(undefined);
  });

  it('regenerates step successfully', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'step-1', status: 'accepted', runId: 'run-1' }])
      .mockResolvedValueOnce([{ id: 'run-1', ideaId: 'idea-1' }]);

    const res = await POST(
      createReq({ userFeedback: 'Сфокусируйся на B2B университетах' }),
      { params: Promise.resolve({ ideaId: 'idea-1', stepId: 'step-1' }) },
    );

    expect(res.status).toBe(200);
    expect(regenerateStepMock).toHaveBeenCalledTimes(1);
    expect(regenerateStepMock).toHaveBeenCalledWith(
      'run-1',
      'step-1',
      'user-1',
      'Сфокусируйся на B2B университетах',
    );
  });

  it('returns 400 when step is currently in progress', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'idea-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'step-1', status: 'running', runId: 'run-1' }]);

    const res = await POST(
      createReq({}),
      { params: Promise.resolve({ ideaId: 'idea-1', stepId: 'step-1' }) },
    );

    expect(res.status).toBe(400);
    expect(regenerateStepMock).not.toHaveBeenCalled();
  });
});
