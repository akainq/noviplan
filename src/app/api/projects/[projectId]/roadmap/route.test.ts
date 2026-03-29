import { beforeEach, describe, expect, it, vi } from 'vitest';

const { limitMock, requireWorkspaceMemberMock } = vi.hoisted(() => ({
  limitMock: vi.fn(),
  requireWorkspaceMemberMock: vi.fn(),
}));

vi.mock('@/db', () => ({
  db: {
    select: vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit: limitMock })) })) })),
    insert: vi.fn(() => ({
      values: vi.fn(() => ({
        onConflictDoNothing: vi.fn(() => ({
          returning: vi.fn().mockResolvedValue([]),
        })),
      })),
    })),
  },
}));

vi.mock('@/db/schema', () => ({
  projects: {},
  projectRoadmaps: { projectId: {} },
  ideas: {},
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

vi.mock('@/lib/roadmaps', () => ({
  startRoadmapGeneration: vi.fn(),
}));

import { GET } from './route';

describe('GET /api/projects/[projectId]/roadmap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns existing roadmap with auth + membership checks', async () => {
    limitMock
      .mockResolvedValueOnce([{ id: 'project-1', workspaceId: 'ws-1' }])
      .mockResolvedValueOnce([{ id: 'rm-1', projectId: 'project-1', status: 'ready', contentJson: { phases: [] } }]);

    const res = await GET(new Request('http://localhost'), {
      params: Promise.resolve({ projectId: 'project-1' }),
    });

    expect(res.status).toBe(200);
    expect(requireWorkspaceMemberMock).toHaveBeenCalledWith('ws-1', 'user-1');
    expect((res as { data: { id: string } }).data.id).toBe('rm-1');
  });
});
