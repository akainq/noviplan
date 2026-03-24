import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registerManagerCoreSkills } from '../manager-core';
import { getSkill, type AgentSkillContext, type ToolAdapter } from '../registry';

function mockToolAdapter(overrides?: Partial<ToolAdapter>): ToolAdapter {
  return {
    listProjects: vi.fn().mockResolvedValue([
      { id: 'proj-1', name: 'Test Project', prefix: 'TP' },
    ]),
    listIdeaTasks: vi.fn().mockResolvedValue([
      { id: 'task-1', title: 'Research market', status: 'todo', executorType: 'human' },
      { id: 'task-2', title: 'Build prototype', status: 'in_progress', executorType: 'human' },
    ]),
    listIdeaArtifacts: vi.fn().mockResolvedValue([]),
    createIdeaArtifact: vi.fn().mockResolvedValue({ id: 'artifact-new' }),
    updateIdeaArtifact: vi.fn().mockResolvedValue({ id: 'artifact-updated' }),
    addIdeaComment: vi.fn().mockResolvedValue({ id: 'comment-new' }),
    ...overrides,
  };
}

function makeContext(tools: ToolAdapter): AgentSkillContext {
  return {
    ideaId: 'idea-1',
    taskId: 'task-1',
    userId: 'user-1',
    workspaceId: 'ws-1',
    idea: {
      title: 'Test Idea',
      description: 'A test idea for unit testing.',
      goalText: 'Validate the concept.',
      status: 'evaluating',
    },
    taskTitle: 'Brainstorm task',
    taskDescription: null,
    tools,
  };
}

describe('Manager Core Skills', () => {
  beforeEach(() => {
    registerManagerCoreSkills();
  });

  describe('manager.core.brainstorm', () => {
    it('is registered and executable', async () => {
      const skill = getSkill('manager.core.brainstorm');
      expect(skill).toBeDefined();
      expect(skill!.id).toBe('manager.core.brainstorm');
    });

    it('produces markdown output with idea title', async () => {
      const tools = mockToolAdapter();
      const ctx = makeContext(tools);
      const skill = getSkill('manager.core.brainstorm')!;

      const result = await skill.execute(ctx);

      expect(result).toContain('# Brainstorm: Test Idea');
      expect(result).toContain('Validate the concept.');
      expect(result).toContain('Key Questions');
      expect(result).toContain('Suggested Next Steps');
    });

    it('creates an artifact and a comment', async () => {
      const tools = mockToolAdapter();
      const ctx = makeContext(tools);
      const skill = getSkill('manager.core.brainstorm')!;

      await skill.execute(ctx);

      expect(tools.createIdeaArtifact).toHaveBeenCalledOnce();
      expect(tools.addIdeaComment).toHaveBeenCalledOnce();

      const artifactCall = vi.mocked(tools.createIdeaArtifact).mock.calls[0][0];
      expect(artifactCall.title).toContain('Brainstorm');
      expect(artifactCall.artifactType).toBe('analysis');
    });
  });

  describe('manager.core.plan', () => {
    it('is registered and executable', async () => {
      const skill = getSkill('manager.core.plan');
      expect(skill).toBeDefined();
      expect(skill!.id).toBe('manager.core.plan');
    });

    it('produces a phased plan with risk matrix', async () => {
      const tools = mockToolAdapter({
        listIdeaArtifacts: vi.fn().mockResolvedValue([
          { id: 'a1', title: 'Brainstorm: Test Idea', content: '...', artifactType: 'analysis' },
        ]),
      });
      const ctx = makeContext(tools);
      const skill = getSkill('manager.core.plan')!;

      const result = await skill.execute(ctx);

      expect(result).toContain('# Execution Plan: Test Idea');
      expect(result).toContain('Phase 1');
      expect(result).toContain('Phase 2');
      expect(result).toContain('Risks');
      expect(result).toContain('Based on Brainstorm');
    });

    it('creates a document artifact', async () => {
      const tools = mockToolAdapter();
      const ctx = makeContext(tools);
      const skill = getSkill('manager.core.plan')!;

      await skill.execute(ctx);

      const artifactCall = vi.mocked(tools.createIdeaArtifact).mock.calls[0][0];
      expect(artifactCall.artifactType).toBe('document');
      expect(artifactCall.title).toContain('Plan');
    });
  });

  describe('manager.core.execute', () => {
    it('is registered and executable', async () => {
      const skill = getSkill('manager.core.execute');
      expect(skill).toBeDefined();
      expect(skill!.id).toBe('manager.core.execute');
    });

    it('produces an execution report with task overview', async () => {
      const tools = mockToolAdapter();
      const ctx = makeContext(tools);
      const skill = getSkill('manager.core.execute')!;

      const result = await skill.execute(ctx);

      expect(result).toContain('# Execution Report: Test Idea');
      expect(result).toContain('Task Overview');
      expect(result).toContain('Research market');
      expect(result).toContain('Recommended Actions');
    });

    it('creates a brief artifact', async () => {
      const tools = mockToolAdapter();
      const ctx = makeContext(tools);
      const skill = getSkill('manager.core.execute')!;

      await skill.execute(ctx);

      const artifactCall = vi.mocked(tools.createIdeaArtifact).mock.calls[0][0];
      expect(artifactCall.artifactType).toBe('brief');
      expect(artifactCall.title).toContain('Execution Report');
    });
  });
});
