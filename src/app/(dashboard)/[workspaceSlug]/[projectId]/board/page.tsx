'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Filter } from 'lucide-react';
import { Board } from '@/components/board/Board';
import { TaskPanel } from '@/components/board/TaskPanel';
import { CreateTaskModal } from '@/components/board/CreateTaskModal';
import { useTasks } from '@/hooks/useTasks';
import { useColumns } from '@/hooks/useColumns';
import { useSprints } from '@/hooks/useSprints';
import type { TaskData } from '@/components/board/TaskCard';

type SprintFilter = 'all' | 'backlog' | string;

export default function BoardPage() {
  const { workspaceSlug, projectId } = useParams<{ workspaceSlug: string; projectId: string }>();

  const { columns } = useColumns(projectId);
  const { sprints } = useSprints(projectId);

  const [sprintFilter, setSprintFilter] = useState<SprintFilter>('all');
  const [members, setMembers] = useState<{ id: string; name: string; avatarUrl?: string | null }[]>([]);

  const sprintIdParam =
    sprintFilter === 'all' ? undefined :
    sprintFilter === 'backlog' ? 'backlog' :
    sprintFilter;

  const { tasks, createTask, moveTask, updateTask, fetchTasks } = useTasks({
    projectId,
    sprintId: sprintIdParam,
  });

  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null);
  const [createColumnId, setCreateColumnId] = useState<string | null>(null);
  const [projectTags, setProjectTags] = useState<{ id: string; name: string; color: string | null }[]>([]);

  // Fetch project tags
  useEffect(() => {
    fetch(`/api/projects/${projectId}/tags`).then((r) => r.json()).then(setProjectTags).catch(() => {});
  }, [projectId]);

  // Fetch members
  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => r.json())
      .then((wss: { id: string; slug: string }[]) => {
        const ws = wss.find((w) => w.slug === workspaceSlug);
        if (ws) {
          fetch(`/api/workspaces/${ws.id}/members`)
            .then((r) => r.json())
            .then((m: { user: { id: string; name: string; avatarUrl?: string | null } }[]) =>
              setMembers(m.map((x) => x.user)),
            )
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [workspaceSlug]);

  function handleTaskMove(taskId: string, columnId: string, position: number) {
    moveTask(taskId, columnId, position);
  }

  async function handleCreateTask(data: {
    title: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    assigneeId?: string;
    estimateValue?: number;
    estimateUnit?: string;
    executorType?: string;
    agentSkillId?: string;
  }) {
    if (!createColumnId) return;
    try {
      await createTask({
        ...data,
        columnId: createColumnId,
        sprintId: sprintFilter !== 'all' && sprintFilter !== 'backlog' ? sprintFilter : undefined,
      });
    } catch (err) {
      console.error('handleCreateTask error:', err);
    }
  }

  function handleTaskUpdate(taskId: string, data: Record<string, unknown>) {
    updateTask(taskId, data);
    // Refresh selected task
    setSelectedTask((prev) => prev && prev.id === taskId ? { ...prev, ...data } as TaskData : prev);
  }

  async function handleTimerToggle(taskId: string, action: 'pause' | 'resume') {
    await fetch(`/api/projects/${projectId}/tasks/${taskId}/timer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    fetchTasks();
  }

  const activeSprints = sprints.filter((s) => s.status !== 'completed');

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Доска</h2>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-[var(--muted)]" />
          <select
            value={sprintFilter}
            onChange={(e) => setSprintFilter(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">Все задачи</option>
            <option value="backlog">Без спринта (бэклог)</option>
            {activeSprints.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.status === 'active' ? ' ●' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <Board
          columns={columns}
          tasks={tasks}
          onTaskMove={handleTaskMove}
          onAddTask={(columnId) => setCreateColumnId(columnId)}
          onTaskClick={setSelectedTask}
          onTimerToggle={handleTimerToggle}
        />
      </div>

      <TaskPanel
        task={selectedTask}
        projectId={projectId}
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        onUpdate={handleTaskUpdate}
        onMoveTask={moveTask}
        onAgentRun={fetchTasks}
        members={members}
        sprints={sprints}
        columns={columns}
        tags={projectTags}
      />

      <CreateTaskModal
        open={!!createColumnId}
        onClose={() => setCreateColumnId(null)}
        onSubmit={handleCreateTask}
        members={members}
      />
    </div>
  );
}
