'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Plus, GripVertical, Calendar } from 'lucide-react';
import { useTasks } from '@/hooks/useTasks';
import { useColumns } from '@/hooks/useColumns';
import { useSprints } from '@/hooks/useSprints';
import { TiptapEditor } from '@/components/editor/TiptapEditor';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { TagBadge } from '@/components/common/TagBadge';
import { Avatar } from '@/components/common/Avatar';
import { TaskPanel } from '@/components/board/TaskPanel';
import { formatDate } from '@/lib/utils';
import { ESTIMATE_UNITS, formatEstimate, type EstimateUnit } from '@/lib/estimate';
import type { TaskData } from '@/components/board/TaskCard';

export default function BacklogPage() {
  const { workspaceSlug, projectId } = useParams<{ workspaceSlug: string; projectId: string }>();

  const { tasks, createTask, updateTask, fetchTasks } = useTasks({ projectId, sprintId: 'backlog' });
  const { columns } = useColumns(projectId);
  const { sprints } = useSprints(projectId);

  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [deadline, setDeadline] = useState('');
  const [estimateValue, setEstimateValue] = useState('');
  const [estimateUnit, setEstimateUnit] = useState<EstimateUnit>('hours');
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  const [assigneeId, setAssigneeId] = useState('');
  const [projectTags, setProjectTags] = useState<{ id: string; name: string; color: string | null }[]>([]);

  useEffect(() => {
    fetch(`/api/projects/${projectId}/tags`).then((r) => r.json()).then(setProjectTags).catch(() => {});
  }, [projectId]);

  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => r.json())
      .then((wss: { id: string; slug: string }[]) => {
        const ws = wss.find((w) => w.slug === workspaceSlug);
        if (ws) {
          fetch(`/api/workspaces/${ws.id}/members`)
            .then((r) => r.json())
            .then((m: { user: { id: string; name: string } }[]) =>
              setMembers(m.map((x) => x.user)),
            )
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [workspaceSlug]);

  const activeSprints = sprints.filter((s) => s.status !== 'completed');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || columns.length === 0) return;

    await createTask({
      title: title.trim(),
      description: description.trim() || undefined,
      columnId: columns[0].id,
      sprintId: null,
      priority,
      assigneeId: assigneeId || undefined,
      estimateValue: estimateValue ? parseFloat(estimateValue) : undefined,
      estimateUnit: estimateValue ? estimateUnit : undefined,
    });
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDeadline('');
    setEstimateValue('');
    setEstimateUnit('hours');
    setAssigneeId('');
    setCreating(false);
  }

  async function handleAssignToSprint(taskId: string, sprintId: string) {
    await updateTask(taskId, { sprintId });
    fetchTasks();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Бэклог</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Задачи без спринта · {tasks.length} задач
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Добавить
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="mt-4 rounded-xl border border-[var(--border)] bg-white p-4">
          <div className="space-y-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Название задачи"
              className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              autoFocus
            />
            <TiptapEditor
              content={description}
              onChange={setDescription}
              placeholder="Описание (опционально)"
            />
            <div className="flex flex-wrap gap-3">
              <div className="min-w-[140px] flex-1">
                <label className="mb-1 block text-xs text-[var(--muted)]">Приоритет</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as typeof priority)}
                  className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="low">Низкий</option>
                  <option value="medium">Средний</option>
                  <option value="high">Высокий</option>
                  <option value="urgent">Срочный</option>
                </select>
              </div>
              {members.length > 0 && (
                <div className="min-w-[140px] flex-1">
                  <label className="mb-1 block text-xs text-[var(--muted)]">Исполнитель</label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="">Не назначен</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="min-w-[140px] flex-1">
                <label className="mb-1 block text-xs text-[var(--muted)]">Дедлайн</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="flex min-w-0 flex-1 gap-2">
                <div className="min-w-[80px] flex-1">
                  <label className="mb-1 block text-xs text-[var(--muted)]">Оценка</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={estimateValue}
                    onChange={(e) => setEstimateValue(e.target.value)}
                    placeholder="—"
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="min-w-[100px] flex-1">
                  <label className="mb-1 block text-xs text-[var(--muted)]">Единица</label>
                  <select
                    value={estimateUnit}
                    onChange={(e) => setEstimateUnit(e.target.value as EstimateUnit)}
                    className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    {ESTIMATE_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { setCreating(false); setTitle(''); setDescription(''); setPriority('medium'); setDeadline(''); setEstimateValue(''); setEstimateUnit('hours'); setAssigneeId(''); }}
              className="rounded-lg px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              Создать
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 space-y-1">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="group flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--border)] bg-white px-4 py-3 transition-colors hover:shadow-sm"
          >
            <GripVertical className="h-4 w-4 text-[var(--muted)] opacity-0 group-hover:opacity-100" />

            <span
              className="flex-1 text-sm text-[var(--foreground)]"
              onClick={() => setSelectedTask(task)}
            >
              {task.title}
            </span>

            {task.tags && task.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {task.tags.map((tag) => (
                  <TagBadge key={tag.id} name={tag.name} color={tag.color} />
                ))}
              </div>
            )}

            {task.deadline && (
              <span className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
                <Calendar className="h-3 w-3" />
                {formatDate(task.deadline)}
              </span>
            )}

            {task.priority && <PriorityBadge priority={task.priority} />}

            {task.estimateValue != null && task.estimateUnit && (
              <span className="rounded bg-[#f1f1ef] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                {formatEstimate(task.estimateValue, task.estimateUnit)}
              </span>
            )}

            {task.assignee && (
              <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="sm" />
            )}

            {activeSprints.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    handleAssignToSprint(task.id, e.target.value);
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                className="rounded-md border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--muted)] opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
              >
                <option value="">→ Спринт</option>
                {activeSprints.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            )}
          </div>
        ))}

        {tasks.length === 0 && !creating && (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
            Бэклог пуст
          </div>
        )}
      </div>

      <TaskPanel
        task={selectedTask}
        projectId={projectId}
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        onUpdate={(taskId, data) => { updateTask(taskId, data); setSelectedTask((prev) => prev && prev.id === taskId ? { ...prev, ...data } as TaskData : prev); }}
        onAgentRun={fetchTasks}
        members={members}
        sprints={sprints}
        columns={columns}
        tags={projectTags}
      />
    </div>
  );
}
