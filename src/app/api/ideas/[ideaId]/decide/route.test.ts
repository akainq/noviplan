import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';

const {
  limitMock,
  insertMock,
  insertProjectRoadmapValuesMock,
  onConflictDoNothingMock,
  updateReturningMock,
  requireWorkspaceMemberMock,
  startRoadmapGenerationMock,
} = vi.hoisted(() => {
  const limit = vi.fn();
  const insertProjectRoadmapValues = vi.fn();
  const onConflictDoNothing = vi.fn().mockResolvedValue(undefined);
  const updateReturning = vi.fn().mockResolvedValue([{ id: 'idea-1', status: 'promoted' }]);

  insertProjectRoadmapValues.mockReturnValue({ onConflictDoNothing });

  return {
    limitMock: limit,
    insertMock: vi.fn(),
    insertProjectRoadmapValuesMock: insertProjectRoadmapValues,
    onConflictDoNothingMock: onConflictDoNothing,
    updateReturningMock: updateReturning,
    requireWorkspaceMemberMock: vi.fn(),
    startRoadmapGenerationMock: vi.fn(),
  };
});

vi.mock('@/db', () => ({
  db: {
    select: vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit: limitMock })) })) })),
    insert: insertMock,
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({
          returning: updateReturningMock,
        })),
      })),
    })),
  },
}));

vi.mock('@/db/schema', () => ({
  ideas: {},
  projects: {},
  columns: {},
  projectArtifacts: {},
  projectRoadmaps: { projectId: {} },
}));

vi.mock('drizzle-orm', () => ({
  eq: vi.fn(() => ({})),
}));

vi.mock('@/lib/validators', () => ({
  decideIdeaSchema: {
    safeParse: vi.fn((value: unknown) => ({ success: true, data: value })),
  },
}));

vi.mock('@/lib/api-utils', () => ({
  requireAuth: vi.fn().mockResolvedValue({ user: { id: 'user-1' } }),
  requireWorkspaceMember: requireWorkspaceMemberMock,
  jsonOk: (data: unknown, status = 200) => ({ status, data }),
  jsonError: (error: string, status = 400) => ({ status, error }),
  handleApiError: (error: unknown) => ({ status: 500, error: String(error) }),
}));

vi.mock('@/lib/roadmaps', () => ({
  startRoadmapGeneration: startRoadmapGenerationMock,
}));

import { POST } from './route';

function createReq(body: unknown): NextRequest {
  return {
    json: async () => body,
  } as NextRequest;
}

describe('POST /api/ideas/[ideaId]/decide', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    insertMock.mockReset();
    insertMock
      .mockReturnValueOnce({
        values: vi.fn(() => ({
          returning: vi.fn().mockResolvedValue([{ id: 'project-1', workspaceId: 'ws-1' }]),
        })),
      })
      .mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      })
      .mockReturnValueOnce({
        values: insertProjectRoadmapValuesMock,
      });

    updateReturningMock.mockResolvedValue([{ id: 'idea-1', status: 'promoted' }]);
    onConflictDoNothingMock.mockResolvedValue(undefined);
    limitMock.mockResolvedValue([{ id: 'idea-1', workspaceId: 'ws-1', title: 'Test idea' }]);
  });

  it('seeds project roadmap and starts async generation on promote', async () => {
    const res = await POST(
      createReq({ decision: 'promote', projectName: 'Project from idea' }),
      { params: Promise.resolve({ ideaId: 'idea-1' }) },
    );

    expect(res.status).toBe(200);
    expect(insertProjectRoadmapValuesMock).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: 'project-1',
        workspaceId: 'ws-1',
        sourceIdeaId: 'idea-1',
        status: 'generating',
      }),
    );
    expect(onConflictDoNothingMock).toHaveBeenCalledTimes(1);
    expect(startRoadmapGenerationMock).toHaveBeenCalledWith({
      projectId: 'project-1',
      workspaceId: 'ws-1',
      ideaId: 'idea-1',
    });
  });
});
