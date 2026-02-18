'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { Search, Filter, SortAsc, SortDesc, Plus } from 'lucide-react';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { Avatar } from '@/components/common/Avatar';
import { TagBadge } from '@/components/common/TagBadge';
import { TaskPanel } from '@/components/board/TaskPanel';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { TaskData } from '@/components/board/TaskCard';

type SortField = 'slug' | 'title' | 'priority' | 'assignee' | 'project' | 'deadline' | 'updatedAt' | 'createdAt';
type SortDir = 'asc' | 'desc';

const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };

interface WsTask extends TaskData {
  projectName?: string;
  projectPrefix?: string;
  columnName?: string;
  columnColor?: string;
}

export default function WorkspaceTasksPage() {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();

  const [tasks, setTasks] = useState<WsTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [workspaceId, setWorkspaceId] = useState('');
  const [members, setMembers] = useState<{ id: string; name: string; avatarUrl?: string | null }[]>([]);

  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterAssignee, setFilterAssignee] = useState('all');
  const [filterTag, setFilterTag] = useState('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedTask, setSelectedTask] = useState<WsTask | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Quick create state
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newProjectId, setNewProjectId] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  function refetchTasks(wsId: string) {
    fetch(`/api/workspaces/${wsId}/tasks`).then((r) => r.json()).then(setTasks).catch(() => {});
  }

  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => r.json())
      .then((wss: { id: string; slug: string }[]) => {
        const ws = wss.find((w) => w.slug === workspaceSlug);
        if (!ws) return;
        setWorkspaceId(ws.id);

        fetch(`/api/workspaces/${ws.id}/tasks`).then((r) => r.json()).then((data) => { setTasks(data); setLoading(false); }).catch(() => setLoading(false));
        fetch(`/api/workspaces/${ws.id}/members`).then((r) => r.json()).then((m: { user: { id: string; name: string; avatarUrl?: string | null } }[]) => setMembers(m.map((x) => x.user))).catch(() => {});
      })
      .catch(() => setLoading(false));
  }, [workspaceSlug]);

  // Extract unique projects from tasks
  const taskProjects = useMemo(() => {
    const map = new Map<string, string>();
    tasks.forEach((t) => { if (t.projectId && t.projectName) map.set(t.projectId, t.projectName); });
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [tasks]);

  // Extract unique tags from tasks
  const allTags = useMemo(() => {
    const map = new Map<string, { id: string; name: string; color?: string | null }>();
    tasks.forEach((t) => {
      (t.tags ?? []).forEach((tag) => { if (!map.has(tag.id)) map.set(tag.id, tag); });
    });
    return Array.from(map.values());
  }, [tasks]);

  const filtered = useMemo(() => {
    let result = [...tasks];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(q) || (t.slug ?? '').toLowerCase().includes(q));
    }
    if (filterProject !== 'all') result = result.filter((t) => t.projectId === filterProject);
    if (filterPriority !== 'all') result = result.filter((t) => t.priority === filterPriority);
    if (filterAssignee === 'none') result = result.filter((t) => !t.assignee);
    else if (filterAssignee !== 'all') result = result.filter((t) => t.assignee?.id === filterAssignee);
    if (filterTag !== 'all') result = result.filter((t) => (t.tags ?? []).some((tag) => tag.id === filterTag));

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'slug': cmp = (a.slug ?? '').localeCompare(b.slug ?? ''); break;
        case 'title': cmp = a.title.localeCompare(b.title); break;
        case 'priority': cmp = (priorityOrder[a.priority as keyof typeof priorityOrder] ?? 2) - (priorityOrder[b.priority as keyof typeof priorityOrder] ?? 2); break;
        case 'assignee': cmp = (a.assignee?.name ?? 'яяя').localeCompare(b.assignee?.name ?? 'яяя'); break;
        case 'project': cmp = (a.projectName ?? '').localeCompare(b.projectName ?? ''); break;
        case 'deadline': cmp = (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'); break;
        case 'updatedAt': cmp = (a.updatedAt ?? '').toString().localeCompare((b.updatedAt ?? '').toString()); break;
        case 'createdAt': cmp = (a.createdAt ?? '').toString().localeCompare((b.createdAt ?? '').toString()); break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [tasks, search, filterProject, filterPriority, filterAssignee, filterTag, sortField, sortDir]);

  function toggleSort(field: SortField) {
    if (sortField === field) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  }

  function renderSortIcon(field: SortField) {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? <SortAsc className="inline h-3 w-3 ml-0.5" /> : <SortDesc className="inline h-3 w-3 ml-0.5" />;
  }

  const activeFilters = [filterProject, filterPriority, filterAssignee, filterTag].filter((f) => f !== 'all').length;

  async function handleQuickCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newProjectId) return;
    setCreateLoading(true);
    try {
      // Get first column of the project
      const colRes = await fetch(`/api/projects/${newProjectId}/columns`);
      const cols = await colRes.json();
      if (!cols.length) { setCreateLoading(false); return; }
      const firstCol = cols.sort((a: { position: number }, b: { position: number }) => a.position - b.position)[0];

      await fetch(`/api/projects/${newProjectId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDesc.trim() || undefined,
          columnId: firstCol.id,
          sprintId: null,
        }),
      });

      setNewTitle('');
      setNewDesc('');
      setNewProjectId('');
      setCreating(false);
      if (workspaceId) refetchTasks(workspaceId);
    } catch {}
    setCreateLoading(false);
  }

  if (loading) return <div className="py-12 text-center text-[var(--muted)]">Загрузка...</div>;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Задачи</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[var(--muted)]">{filtered.length} из {tasks.length}</span>
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Новая задача
          </button>
        </div>
      </div>

      {creating && (
        <form onSubmit={handleQuickCreate} className="mt-4 rounded-md border border-[var(--border)] bg-white p-4">
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Название задачи"
                className="flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                autoFocus
              />
              <select
                value={newProjectId}
                onChange={(e) => setNewProjectId(e.target.value)}
                className="w-48 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">Проект...</option>
                {taskProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Описание (опционально)"
              className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { setCreating(false); setNewTitle(''); setNewDesc(''); setNewProjectId(''); }}
              className="rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!newTitle.trim() || !newProjectId || createLoading}
              className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              {createLoading ? 'Создание...' : 'Создать'}
            </button>
          </div>
        </form>
      )}

      {/* Search + filters */}
      <div className="mt-4 flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-md border border-[var(--border)] bg-white px-3 py-1.5">
          <Search className="h-4 w-4 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию или ID..."
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          {search && <button onClick={() => setSearch('')} className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]">✕</button>}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm',
            showFilters || activeFilters > 0
              ? 'border-[var(--accent)] text-[var(--accent)] bg-blue-50'
              : 'border-[var(--border)] text-[var(--muted)] hover:bg-[var(--hover-bg)]',
          )}
        >
          <Filter className="h-3.5 w-3.5" />
          Фильтры
          {activeFilters > 0 && <span className="rounded-full bg-[var(--accent)] px-1.5 text-[10px] font-medium text-white">{activeFilters}</span>}
        </button>
      </div>

      {showFilters && (
        <div className="mt-2 flex flex-wrap gap-2 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
          <FSelect label="Проект" value={filterProject} onChange={setFilterProject}>
            <option value="all">Все</option>
            {taskProjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </FSelect>
          <FSelect label="Приоритет" value={filterPriority} onChange={setFilterPriority}>
            <option value="all">Все</option>
            <option value="urgent">Срочный</option>
            <option value="high">Высокий</option>
            <option value="medium">Средний</option>
            <option value="low">Низкий</option>
          </FSelect>
          <FSelect label="Исполнитель" value={filterAssignee} onChange={setFilterAssignee}>
            <option value="all">Все</option>
            <option value="none">Без исполнителя</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </FSelect>
          {allTags.length > 0 && (
            <FSelect label="Тег" value={filterTag} onChange={setFilterTag}>
              <option value="all">Все</option>
              {allTags.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </FSelect>
          )}
          {activeFilters > 0 && (
            <button onClick={() => { setFilterProject('all'); setFilterPriority('all'); setFilterAssignee('all'); setFilterTag('all'); }} className="self-end text-xs text-[var(--accent)] hover:underline">Сбросить</button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <Th onClick={() => toggleSort('slug')} className="text-left w-24">ID {renderSortIcon('slug')}</Th>
              <Th onClick={() => toggleSort('title')} className="text-left">Заголовок {renderSortIcon('title')}</Th>
              <Th onClick={() => toggleSort('project')} className="text-left w-32">Проект {renderSortIcon('project')}</Th>
              <Th className="text-left w-28">Статус</Th>
              <Th onClick={() => toggleSort('assignee')} className="text-left w-36">Исполнитель {renderSortIcon('assignee')}</Th>
              <Th className="text-left w-40">Теги</Th>
              <Th onClick={() => toggleSort('deadline')} className="text-left w-28">Дедлайн {renderSortIcon('deadline')}</Th>
              <Th onClick={() => toggleSort('updatedAt')} className="text-left w-28">Обновлена {renderSortIcon('updatedAt')}</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((task) => (
              <tr
                key={task.id}
                onClick={() => setSelectedTask(task)}
                className="cursor-pointer border-b border-[var(--border)] transition-colors hover:bg-[var(--hover-bg)]"
              >
                <td className="py-2.5 pr-4">
                  <span className="text-xs font-medium text-[var(--accent)]">{task.slug || '—'}</span>
                </td>
                <td className="py-2.5 pr-4">
                  <div className="flex items-center gap-2">
                    {task.priority && <PriorityIcon priority={task.priority} />}
                    <span className="text-[var(--foreground)]">{task.title}</span>
                  </div>
                </td>
                <td className="py-2.5 pr-4">
                  <span className="rounded bg-[var(--hover-bg)] px-1.5 py-0.5 text-xs text-[var(--muted)]">{task.projectName}</span>
                </td>
                <td className="py-2.5 pr-4 whitespace-nowrap">
                  <span className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                    <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: task.columnColor ?? '#91918e' }} />
                    {task.columnName}
                  </span>
                </td>
                <td className="py-2.5 pr-4">
                  {task.assignee ? (
                    <div className="flex items-center gap-1.5">
                      <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="sm" />
                      <span className="text-xs text-[var(--foreground)]">{task.assignee.name}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--muted)]">—</span>
                  )}
                </td>
                <td className="py-2.5 pr-4">
                  {task.tags && task.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {task.tags.map((tag) => (
                        <TagBadge key={tag.id} name={tag.name} color={tag.color} />
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--muted)]">—</span>
                  )}
                </td>
                <td className="py-2.5 pr-4 text-xs text-[var(--muted)]">
                  {task.deadline ? formatDate(task.deadline) : '—'}
                </td>
                <td className="py-2.5 text-xs text-[var(--muted)]">
                  {task.updatedAt ? formatDate(task.updatedAt) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="flex h-32 items-center justify-center text-sm text-[var(--muted)]">
            {search || activeFilters > 0 ? 'Ничего не найдено' : 'Задач пока нет'}
          </div>
        )}
      </div>

      {selectedTask && (
        <TaskPanelWithTags
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={async (taskId, data) => {
            await fetch(`/api/projects/${selectedTask.projectId}/tasks/${taskId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data),
            });
            if (workspaceId) refetchTasks(workspaceId);
            setSelectedTask((prev) => prev && prev.id === taskId ? { ...prev, ...data } as WsTask : prev);
          }}
          members={members}
        />
      )}
    </div>
  );
}

function TaskPanelWithTags({
  task,
  onClose,
  onUpdate,
  members,
}: {
  task: WsTask;
  onClose: () => void;
  onUpdate: (taskId: string, data: Record<string, unknown>) => void;
  members: { id: string; name: string; avatarUrl?: string | null }[];
}) {
  const [projectTags, setProjectTags] = useState<{ id: string; name: string; color: string | null }[]>([]);
  const [projectColumns, setProjectColumns] = useState<{ id: string; name: string; color?: string | null }[]>([]);
  const [projectSprints, setProjectSprints] = useState<{ id: string; name: string; status: string }[]>([]);

  useEffect(() => {
    if (task.projectId) {
      fetch(`/api/projects/${task.projectId}/tags`).then((r) => r.json()).then(setProjectTags).catch(() => {});
      fetch(`/api/projects/${task.projectId}/columns`).then((r) => r.json()).then(setProjectColumns).catch(() => {});
      fetch(`/api/projects/${task.projectId}/sprints`).then((r) => r.json()).then(setProjectSprints).catch(() => {});
    }
  }, [task.projectId]);

  return (
    <TaskPanel
      task={task}
      projectId={task.projectId}
      open
      onClose={onClose}
      onUpdate={onUpdate}
      members={members}
      tags={projectTags}
      columns={projectColumns}
      sprints={projectSprints}
    />
  );
}

function Th({ children, onClick, className }: { children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <th onClick={onClick} className={cn('pb-2 text-xs font-medium uppercase tracking-wider text-[var(--muted)]', onClick && 'cursor-pointer select-none hover:text-[var(--foreground)]', className)}>
      {children}
    </th>
  );
}

function FSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-[var(--muted)]">{label}:</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-md border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none">
        {children}
      </select>
    </div>
  );
}
