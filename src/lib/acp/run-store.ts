import { randomUUID } from 'node:crypto';
import { runAgentTask } from '@/lib/agents/gateway';
import { acpNameToSkillId } from './agent-registry';
import type { AcpRun, AcpRunStatus, AcpMessage } from './types';

interface AcpRunEntry {
  run: AcpRun;
  /** Resolves when the underlying agent task completes or fails. */
  promise: Promise<void>;
}

const runs = new Map<string, AcpRunEntry>();

export interface CreateRunParams {
  agentName: string;
  input: AcpMessage[];
  ideaId: string;
  taskId: string;
  userId: string;
  taskTitle: string;
  taskDescription: string | null;
}

function nowIso(): string {
  return new Date().toISOString();
}

function updateStatus(entry: AcpRunEntry, status: AcpRunStatus) {
  entry.run.status = status;
  if (status === 'completed' || status === 'failed' || status === 'cancelled') {
    entry.run.finished_at = nowIso();
  }
}

export function createRun(params: CreateRunParams): AcpRunEntry {
  const runId = randomUUID();
  const skillId = acpNameToSkillId(params.agentName);

  const run: AcpRun = {
    agent_name: params.agentName,
    run_id: runId,
    status: 'created',
    output: [],
    error: null,
    created_at: nowIso(),
  };

  const entry: AcpRunEntry = {
    run,
    promise: Promise.resolve(),
  };

  runs.set(runId, entry);

  updateStatus(entry, 'in-progress');

  const taskPromise = runAgentTask({
    taskId: params.taskId,
    ideaId: params.ideaId,
    userId: params.userId,
    skillId,
    taskTitle: params.taskTitle,
    taskDescription: params.taskDescription,
  })
    .then(() => {
      if (entry.run.status === 'in-progress') {
        const textContent = params.input
          .flatMap((m) => m.parts)
          .map((p) => p.content ?? '')
          .join('\n');

        entry.run.output = [
          {
            role: `agent/${params.agentName}`,
            parts: [
              {
                content_type: 'text/plain',
                content: `Agent task completed for idea ${params.ideaId}`,
              },
            ],
            completed_at: nowIso(),
          },
        ];
        updateStatus(entry, 'completed');
      }
    })
    .catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      entry.run.error = { code: 'server_error', message };
      updateStatus(entry, 'failed');
    });

  entry.promise = taskPromise;

  return entry;
}

export function getRun(runId: string): AcpRun | undefined {
  return runs.get(runId)?.run;
}

export function cancelRun(runId: string): AcpRun | undefined {
  const entry = runs.get(runId);
  if (!entry) return undefined;

  if (entry.run.status === 'in-progress' || entry.run.status === 'created') {
    updateStatus(entry, 'cancelled');
  }

  return entry.run;
}

export async function awaitRun(runId: string): Promise<AcpRun | undefined> {
  const entry = runs.get(runId);
  if (!entry) return undefined;
  await entry.promise;
  return entry.run;
}

/** Visible for testing. */
export function _clearRunsForTest() {
  runs.clear();
}
