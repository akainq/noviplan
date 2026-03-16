'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Plus, X, Play, Pause, CheckCircle2, Trash2, ArrowRight } from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Avatar } from '@/components/common/Avatar';
import { sumEstimates, formatSums, formatEstimate } from '@/lib/estimate';
import type { TaskData } from '@/components/board/TaskCard';

interface SprintDetail {
  id: string;
  name: string;
  goal?: string | null;
  status: 'planning' | 'active' | 'completed';
  startDate?: string | null;
  endDate?: string | null;
}

export default function SprintDetailPage() {
  const { workspaceSlug, projectId, sprintId } = useParams<{
    workspaceSlug: string;
    projectId: string;
    sprintId: string;
  }>();
  const router = useRouter();

  const [sprint, setSprint] = useState<SprintDetail | null>(null);
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [backlogTasks, setBacklogTasks] = useState<TaskData[]>([]);
  const [showBacklog, setShowBacklog] = useState(false);
  const [columns, setColumns] = useState<{ id: string; name: string; color?: string | null }[]>([]);

  // Editing state
  const [editName, setEditName] = useState('');
  const [editGoal, setEditGoal] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

  const fetchTasks = useCallback(async () => {
    const res = await fetch(`/api/projects/${projectId}/tasks?sprintId=${sprintId}`);
    if (res.ok) setTasks(await res.json());
  }, [projectId, sprintId]);

  const fetchBacklog = useCallback(async () => {
    const res = await fetch(`/api/projects/${projectId}/tasks?sprintId=backlog`);
    if (res.ok) setBacklogTasks(await res.json());
  }, [projectId]);

  useEffect(() => {
    const loadSprint = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}/sprints`);
        if (!res.ok) return;
        const sprints: SprintDetail[] = await res.json();
        const currentSprint = sprints.find((item) => item.id === sprintId);
        if (!currentSprint) return;
        setSprint(currentSprint);
        setEditName(currentSprint.name);
        setEditGoal(currentSprint.goal ?? '');
        setEditStart(currentSprint.startDate ?? '');
        setEditEnd(currentSprint.endDate ?? '');
      } catch {}
    };

    const loadTasks = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}/tasks?sprintId=${sprintId}`);
        if (res.ok) setTasks(await res.json());
      } catch {}
    };

    const loadColumns = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}/columns`);
        if (res.ok) setColumns(await res.json());
      } catch {}
    };

    // Fetch sprint info from the sprints list
    void loadSprint();
    void loadTasks();
    void loadColumns();
  }, [projectId, sprintId]);

  async function handleSave() {
    if (!editName.trim()) return;
    const res = await fetch(`/api/sprints/${sprintId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: editName.trim(),
        goal: editGoal.trim() || null,
        startDate: editStart || null,
        endDate: editEnd || null,
      }),
    });
    if (res.ok) {
      const updated = await res.json();
      setSprint((prev) => prev ? { ...prev, ...updated } : null);
    }
  }

  async function handleStatusChange(status: 'planning' | 'active' | 'completed') {
    const res = await fetch(`/api/sprints/${sprintId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setSprint((prev) => prev ? { ...prev, status } : null);
    }
  }

  async function handleDelete() {
    if (!confirm('Удалить спринт? Задачи будут перемещены в бэклог.')) return;
    const res = await fetch(`/api/sprints/${sprintId}`, { method: 'DELETE' });
    if (res.ok) router.push(`/${workspaceSlug}/${projectId}/sprints`);
  }

  async function handleAddFromBacklog(taskId: string) {
    await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sprintId }),
    });
    fetchTasks();
    fetchBacklog();
  }

  async function handleRemoveFromSprint(taskId: string) {
    await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sprintId: null }),
    });
    fetchTasks();
  }

  // Workload by assignee
  const workload = (() => {
    const byAssignee: Record<string, { name: string; avatarUrl?: string | null; tasks: TaskData[] }> = {};
    const unassigned: TaskData[] = [];

    for (const t of tasks) {
      if (t.assignee) {
        if (!byAssignee[t.assignee.id]) {
          byAssignee[t.assignee.id] = { name: t.assignee.name, avatarUrl: t.assignee.avatarUrl, tasks: [] };
        }
        byAssignee[t.assignee.id].tasks.push(t);
      } else {
        unassigned.push(t);
      }
    }

    return { byAssignee, unassigned };
  })();

  const totalSums = sumEstimates(tasks);

  // Tracking: progress by column
  const tasksByColumn = (() => {
    const map: Record<string, TaskData[]> = {};
    for (const col of columns) map[col.id] = [];
    for (const t of tasks) {
      if (map[t.columnId]) map[t.columnId].push(t);
    }
    return map;
  })();

  const doneColumn = columns.length > 0 ? columns[columns.length - 1] : null;
  const doneCount = doneColumn ? (tasksByColumn[doneColumn.id]?.length ?? 0) : 0;
  const progressPercent = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  function getDaysRemaining(): string {
    if (!sprint?.endDate) return '';
    const end = new Date(sprint.endDate);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / 86400000);
    if (diff < 0) return `Просрочен на ${Math.abs(diff)} дн.`;
    if (diff === 0) return 'Последний день';
    return `${diff} дн. осталось`;
  }

  if (!sprint) {
    return <div className="py-12 text-center text-[var(--muted)]">Загрузка...</div>;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <button
        onClick={() => router.push(`/${workspaceSlug}/${projectId}/sprints`)}
        className="mb-4 flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Все спринты
      </button>

      {/* Sprint info - editable */}
      <div className="rounded-md border border-[var(--border)] bg-white p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-3">
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleSave}
              className="w-full border-none text-xl font-bold text-[var(--foreground)] focus:outline-none"
            />
            <input
              value={editGoal}
              onChange={(e) => setEditGoal(e.target.value)}
              onBlur={handleSave}
              placeholder="Цель спринта..."
              className="w-full border-none text-sm text-[var(--muted)] placeholder:text-[var(--muted)] focus:outline-none"
            />

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs text-[var(--muted)]">Начало:</label>
                <input
                  type="date"
                  value={editStart}
                  onChange={(e) => setEditStart(e.target.value)}
                  onBlur={handleSave}
                  className="rounded-md border border-[var(--border)] px-2 py-1 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-[var(--muted)]">Конец:</label>
                <input
                  type="date"
                  value={editEnd}
                  onChange={(e) => setEditEnd(e.target.value)}
                  onBlur={handleSave}
                  className="rounded-md border border-[var(--border)] px-2 py-1 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {sprint.status === 'planning' && (
              <button onClick={() => handleStatusChange('active')} className="flex items-center gap-1 rounded-md bg-[#D3E5EF] px-3 py-1.5 text-xs font-medium text-[#527CCA] hover:opacity-80">
                <Play className="h-3 w-3" /> Запустить
              </button>
            )}
            {sprint.status === 'active' && (
              <button onClick={() => handleStatusChange('completed')} className="flex items-center gap-1 rounded-md bg-[#DBEDDB] px-3 py-1.5 text-xs font-medium text-[#4D7C55] hover:opacity-80">
                <CheckCircle2 className="h-3 w-3" /> Завершить
              </button>
            )}
            {sprint.status === 'completed' && (
              <button onClick={() => handleStatusChange('planning')} className="flex items-center gap-1 rounded-md bg-[#f1f1ef] px-3 py-1.5 text-xs font-medium text-[var(--muted)] hover:opacity-80">
                <Pause className="h-3 w-3" /> В планирование
              </button>
            )}
            <button onClick={handleDelete} className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-red-500">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tracking bar (active sprints) */}
        {sprint.status === 'active' && (
          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span>Прогресс: {doneCount}/{tasks.length} задач ({progressPercent}%)</span>
              <span>{getDaysRemaining()}</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#f1f1ef]">
              <div
                className="h-full rounded-full bg-[#527CCA] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="mt-2 flex gap-4 text-xs text-[var(--muted)]">
              {columns.map((col) => (
                <span key={col.id} className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.color ?? '#91918e' }} />
                  {col.name}: {tasksByColumn[col.id]?.length ?? 0}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Workload summary */}
      <div className="mt-6 rounded-md border border-[var(--border)] bg-white p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Трудоёмкость</h3>
          <span className="text-sm text-[var(--muted)]">Всего: {formatSums(totalSums)}</span>
        </div>

        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-xs text-[var(--muted)]">
              <th className="pb-2">Исполнитель</th>
              <th className="pb-2 text-right">Задач</th>
              <th className="pb-2 text-right">Оценка</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(workload.byAssignee).map(([id, data]) => {
              const sums = sumEstimates(data.tasks);
              return (
                <tr key={id} className="border-b border-[var(--border)]">
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      <Avatar name={data.name} avatarUrl={data.avatarUrl} size="sm" />
                      <span className="text-[var(--foreground)]">{data.name}</span>
                    </div>
                  </td>
                  <td className="py-2 text-right text-[var(--foreground)]">{data.tasks.length}</td>
                  <td className="py-2 text-right text-[var(--muted)]">{formatSums(sums)}</td>
                </tr>
              );
            })}
            {workload.unassigned.length > 0 && (
              <tr className="border-b border-[var(--border)]">
                <td className="py-2 text-[var(--muted)] italic">Без исполнителя</td>
                <td className="py-2 text-right text-[var(--foreground)]">{workload.unassigned.length}</td>
                <td className="py-2 text-right text-[var(--muted)]">{formatSums(sumEstimates(workload.unassigned))}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Tasks table */}
      <div className="mt-6 rounded-md border border-[var(--border)] bg-white p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Задачи · {tasks.length}</h3>
          <button
            onClick={() => { setShowBacklog(true); fetchBacklog(); }}
            className="flex items-center gap-1 rounded-md bg-[var(--hover-bg)] px-2.5 py-1 text-xs text-[var(--foreground)] hover:bg-[var(--border)]"
          >
            <Plus className="h-3 w-3" /> Из бэклога
          </button>
        </div>

        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-xs text-[var(--muted)]">
              <th className="pb-2">Задача</th>
              <th className="pb-2">Статус</th>
              <th className="pb-2">Приоритет</th>
              <th className="pb-2">Оценка</th>
              <th className="pb-2">Исполнитель</th>
              <th className="pb-2 w-8"></th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const col = columns.find((c) => c.id === task.columnId);
              return (
                <tr key={task.id} className="border-b border-[var(--border)] hover:bg-[var(--hover-bg)]">
                  <td className="py-2 text-[var(--foreground)]">{task.title}</td>
                  <td className="py-2">
                    {col && (
                      <span className="flex items-center gap-1 text-xs text-[var(--muted)]">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.color ?? '#91918e' }} />
                        {col.name}
                      </span>
                    )}
                  </td>
                  <td className="py-2">{task.priority && <PriorityBadge priority={task.priority} />}</td>
                  <td className="py-2 text-[var(--muted)]">
                    {task.estimateValue && task.estimateUnit
                      ? formatEstimate(task.estimateValue, task.estimateUnit)
                      : '—'}
                  </td>
                  <td className="py-2">
                    {task.assignee ? (
                      <div className="flex items-center gap-1.5">
                        <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="sm" />
                        <span className="text-xs text-[var(--foreground)]">{task.assignee.name}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--muted)]">—</span>
                    )}
                  </td>
                  <td className="py-2">
                    <button
                      onClick={() => handleRemoveFromSprint(task.id)}
                      className="rounded p-0.5 text-[var(--muted)] opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100 [tr:hover_&]:opacity-100"
                      title="Вернуть в бэклог"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {tasks.length === 0 && (
          <p className="py-6 text-center text-sm text-[var(--muted)]">Нет задач. Добавьте из бэклога.</p>
        )}
      </div>

      {/* Add from backlog modal */}
      {showBacklog && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 pt-24">
          <div className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">Добавить из бэклога</h3>
              <button onClick={() => setShowBacklog(false)} className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-4">
              {backlogTasks.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--muted)]">Бэклог пуст</p>
              ) : (
                <div className="space-y-1">
                  {backlogTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-[var(--hover-bg)]">
                      <span className="flex-1 text-sm text-[var(--foreground)]">{task.title}</span>
                      {task.priority && <PriorityBadge priority={task.priority} />}
                      {task.estimateValue && task.estimateUnit && (
                        <span className="text-xs text-[var(--muted)]">{formatEstimate(task.estimateValue, task.estimateUnit)}</span>
                      )}
                      <button
                        onClick={() => handleAddFromBacklog(task.id)}
                        className="flex items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                      >
                        <ArrowRight className="h-3 w-3" /> Добавить
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
