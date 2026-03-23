import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('@/lib/agents/gateway', () => ({
  runAgentTask: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/agents/manager-core', () => ({
  registerManagerCoreSkills: vi.fn(),
}));

import { createRun, getRun, cancelRun, _clearRunsForTest } from '../run-store';
import type { AcpMessage } from '../types';

const testInput: AcpMessage[] = [
  {
    role: 'user',
    parts: [
      { content_type: 'application/json', content: '{"idea_id": "idea-1"}' },
      { content_type: 'text/plain', content: 'Test brainstorm' },
    ],
  },
];

function createTestRun() {
  return createRun({
    agentName: 'manager-core-brainstorm',
    input: testInput,
    ideaId: 'idea-1',
    taskId: 'task-1',
    userId: 'user-1',
    taskTitle: 'ACP: manager-core-brainstorm',
    taskDescription: 'Test brainstorm',
  });
}

describe('ACP Run Store', () => {
  beforeEach(() => {
    _clearRunsForTest();
    vi.clearAllMocks();
  });

  describe('createRun', () => {
    it('creates a run with a unique run_id', () => {
      const entry = createTestRun();
      expect(entry.run.run_id).toBeDefined();
      expect(typeof entry.run.run_id).toBe('string');
      expect(entry.run.run_id.length).toBeGreaterThan(0);
    });

    it('sets initial status to in-progress', () => {
      const entry = createTestRun();
      expect(entry.run.status).toBe('in-progress');
    });

    it('records agent_name and created_at', () => {
      const entry = createTestRun();
      expect(entry.run.agent_name).toBe('manager-core-brainstorm');
      expect(entry.run.created_at).toBeDefined();
    });

    it('starts with empty output', () => {
      const entry = createTestRun();
      expect(entry.run.output).toEqual([]);
    });
  });

  describe('getRun', () => {
    it('retrieves an existing run', () => {
      const entry = createTestRun();
      const run = getRun(entry.run.run_id);
      expect(run).toBeDefined();
      expect(run!.run_id).toBe(entry.run.run_id);
    });

    it('returns undefined for unknown run_id', () => {
      expect(getRun('nonexistent-run-id')).toBeUndefined();
    });
  });

  describe('cancelRun', () => {
    it('transitions in-progress run to cancelled', () => {
      const entry = createTestRun();
      const run = cancelRun(entry.run.run_id);
      expect(run).toBeDefined();
      expect(run!.status).toBe('cancelled');
      expect(run!.finished_at).toBeDefined();
    });

    it('returns undefined for unknown run_id', () => {
      expect(cancelRun('nonexistent')).toBeUndefined();
    });
  });

  describe('lifecycle', () => {
    it('run completes after gateway resolves', async () => {
      const entry = createTestRun();
      await entry.promise;
      const run = getRun(entry.run.run_id);
      expect(run!.status).toBe('completed');
      expect(run!.output.length).toBeGreaterThan(0);
      expect(run!.finished_at).toBeDefined();
    });

    it('multiple runs have unique ids', () => {
      const entry1 = createTestRun();
      const entry2 = createTestRun();
      expect(entry1.run.run_id).not.toBe(entry2.run.run_id);
    });
  });
});
