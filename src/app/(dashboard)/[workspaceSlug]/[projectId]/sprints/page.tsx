'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Plus, Play, CheckCircle2, Clock, ChevronRight } from 'lucide-react';
import { useSprints } from '@/hooks/useSprints';
import { Avatar } from '@/components/common/Avatar';
import { formatDate } from '@/lib/utils';
import { sumEstimates, formatSums, type EstimateUnit } from '@/lib/estimate';
import type { TaskData } from '@/components/board/TaskCard';
import type { SprintData } from '@/components/sprint/SprintCard';

interface SprintWithTasks extends SprintData {
  tasks: TaskData[];
}

const statusConfig = {
  planning: { label: 'Планирование', icon: Clock, className: 'bg-[#f1f1ef] text-[#91918e]' },
  active: { label: 'Активный', icon: Play, className: 'bg-[#D3E5EF] text-[#527CCA]' },
  completed: { label: 'Завершён', icon: CheckCircle2, className: 'bg-[#DBEDDB] text-[#4D7C55]' },
};

export default function SprintsPage() {
  const { workspaceSlug, projectId } = useParams<{ workspaceSlug: string; projectId: string }>();
  const router = useRouter();
  const { sprints, createSprint, deleteSprint, updateSprint } = useSprints(projectId);

  const [sprintTasks, setSprintTasks] = useState<Record<string, TaskData[]>>({});
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchSprintTasks = useCallback(async (sprintId: string) => {
    const res = await fetch(`/api/projects/${projectId}/tasks?sprintId=${sprintId}`);
    if (res.ok) {
      const data = await res.json();
      setSprintTasks((prev) => ({ ...prev, [sprintId]: data }));
    }
  }, [projectId]);

  useEffect(() => {
    sprints.forEach((s) => fetchSprintTasks(s.id));
  }, [sprints, fetchSprintTasks]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createSprint({ name: name.trim(), goal: goal.trim() || undefined, startDate: startDate || undefined, endDate: endDate || undefined });
    setName(''); setGoal(''); setStartDate(''); setEndDate(''); setCreating(false);
  }

  function getWorkload(tasks: TaskData[]) {
    const byAssignee: Record<string, { name: string; avatarUrl?: string | null; tasks: TaskData[] }> = {};
    let unassigned: TaskData[] = [];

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
  }

  function getDaysRemaining(endDate: string | null | undefined): string {
    if (!endDate) return '';
    const end = new Date(endDate);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / 86400000);
    if (diff < 0) return `просрочен на ${Math.abs(diff)} дн.`;
    if (diff === 0) return 'сегодня';
    return `${diff} дн. осталось`;
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Спринты</h2>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Новый спринт
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="mt-4 rounded-md border border-[var(--border)] bg-white p-4">
          <div className="grid grid-cols-2 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Название" className="col-span-2 rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" autoFocus />
            <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Цель (опционально)" className="col-span-2 rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">Начало</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">Конец</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => setCreating(false)} className="rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]">Отмена</button>
            <button type="submit" disabled={!name.trim()} className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40">Создать</button>
          </div>
        </form>
      )}

      {/* Sprints table */}
      <div className="mt-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              <th className="pb-2 pr-4">Спринт</th>
              <th className="pb-2 pr-4">Статус</th>
              <th className="pb-2 pr-4">Период</th>
              <th className="pb-2 pr-4 text-right">Задачи</th>
              <th className="pb-2 pr-4 text-right">Оценка</th>
              <th className="pb-2 pr-4">Трекинг</th>
              <th className="pb-2 w-8"></th>
            </tr>
          </thead>
          <tbody>
            {sprints.map((sprint) => {
              const tasks = sprintTasks[sprint.id] ?? [];
              const sums = sumEstimates(tasks);
              const status = statusConfig[sprint.status];
              const StatusIcon = status.icon;
              const doneCount = tasks.filter((t) => {
                // Approximate: tasks in last column position
                return false; // Will be shown from column info
              }).length;

              return (
                <tr
                  key={sprint.id}
                  className="border-b border-[var(--border)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
                  onClick={() => router.push(`/${workspaceSlug}/${projectId}/sprints/${sprint.id}`)}
                >
                  <td className="py-3 pr-4">
                    <div>
                      <span className="font-medium text-[var(--foreground)]">{sprint.name}</span>
                      {sprint.goal && (
                        <p className="mt-0.5 text-xs text-[var(--muted)] truncate max-w-xs">{sprint.goal}</p>
                      )}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-medium ${status.className}`}>
                      <StatusIcon className="h-3 w-3" />
                      {status.label}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-[var(--muted)]">
                    {sprint.startDate ? formatDate(sprint.startDate) : '—'}
                    {' → '}
                    {sprint.endDate ? formatDate(sprint.endDate) : '—'}
                  </td>
                  <td className="py-3 pr-4 text-right text-[var(--foreground)]">{tasks.length}</td>
                  <td className="py-3 pr-4 text-right text-[var(--muted)]">{formatSums(sums)}</td>
                  <td className="py-3 pr-4">
                    {sprint.status === 'active' && sprint.endDate && (
                      <span className="text-xs text-[var(--muted)]">
                        {getDaysRemaining(sprint.endDate)}
                      </span>
                    )}
                  </td>
                  <td className="py-3">
                    <ChevronRight className="h-4 w-4 text-[var(--muted)]" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {sprints.length === 0 && !creating && (
          <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
            Спринтов пока нет. Создайте первый!
          </div>
        )}
      </div>
    </div>
  );
}
