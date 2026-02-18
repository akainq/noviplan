'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Search, Filter, Plus, SortAsc, SortDesc } from 'lucide-react';
import { useTasks } from '@/hooks/useTasks';
import { useColumns } from '@/hooks/useColumns';
import { useSprints } from '@/hooks/useSprints';
import { PriorityIcon } from '@/components/common/PriorityIcon';
import { Avatar } from '@/components/common/Avatar';
import { TaskPanel } from '@/components/board/TaskPanel';
import { formatDate } from '@/lib/utils';
import { formatEstimate } from '@/lib/estimate';
import { cn } from '@/lib/utils';
import type { TaskData } from '@/components/board/TaskCard';

type SortField = 'title' | 'priority' | 'assignee' | 'deadline' | 'updatedAt' | 'createdAt';
type SortDir = 'asc' | 'desc';

const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };

export default function TasksListPage() {
  const { workspaceSlug, projectId } = useParams<{ workspaceSlug: string; projectId: string }>();
  const router = useRouter();

  const { tasks, updateTask, fetchTasks } = useTasks({ projectId });
  const { columns } = useColumns(projectId);
  const { sprints } = useSprints(projectId);

  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterColumn, setFilterColumn] = useState<string>('all');
  const [filterSprint, setFilterSprint] = useState<string>('all');
  const [filterAssignee, setFilterAssignee] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null);
  const [members, setMembers] = useState<{ id: string; name: string; avatarUrl?: string | null }[]>([]);
  const [showFilters, setShowFilters] = useState(false);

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

  const filtered = useMemo(() => {
    let result = [...tasks];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(q));
    }
    if (filterPriority !== 'all') {
      result = result.filter((t) => t.priority === filterPriority);
    }
    if (filterColumn !== 'all') {
      result = result.filter((t) => t.columnId === filterColumn);
    }
    if (filterSprint === 'backlog') {
      result = result.filter((t) => !t.sprintId);
    } else if (filterSprint !== 'all') {
      result = result.filter((t) => t.sprintId === filterSprint);
    }
    if (filterAssignee === 'none') {
      result = result.filter((t) => !t.assignee);
    } else if (filterAssignee !== 'all') {
      result = result.filter((t) => t.assignee?.id === filterAssignee);
    }

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'title':
          cmp = a.title.localeCompare(b.title);
          break;
        case 'priority':
          cmp = (priorityOrder[a.priority as keyof typeof priorityOrder] ?? 2) - (priorityOrder[b.priority as keyof typeof priorityOrder] ?? 2);
          break;
        case 'assignee':
          cmp = (a.assignee?.name ?? 'яяя').localeCompare(b.assignee?.name ?? 'яяя');
          break;
        case 'deadline':
          cmp = (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999');
          break;
        case 'updatedAt':
          cmp = (a.updatedAt ?? '').toString().localeCompare((b.updatedAt ?? '').toString());
          break;
        case 'createdAt':
          cmp = (a.createdAt ?? '').toString().localeCompare((b.createdAt ?? '').toString());
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [tasks, search, filterPriority, filterColumn, filterSprint, filterAssignee, sortField, sortDir]);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  function renderSortIcon(field: SortField) {
    if (sortField !== field) return null;
    return sortDir === 'asc'
      ? <SortAsc className="inline h-3 w-3 ml-0.5" />
      : <SortDesc className="inline h-3 w-3 ml-0.5" />;
  }

  const activeFilters = [filterPriority, filterColumn, filterSprint, filterAssignee].filter((f) => f !== 'all').length;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Задачи</h2>
        <span className="text-sm text-[var(--muted)]">{filtered.length} из {tasks.length}</span>
      </div>

      {/* Search + filter bar */}
      <div className="mt-4 flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-md border border-[var(--border)] bg-white px-3 py-1.5">
          <Search className="h-4 w-4 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию..."
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]">✕</button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors',
            showFilters || activeFilters > 0
              ? 'border-[var(--accent)] text-[var(--accent)] bg-blue-50'
              : 'border-[var(--border)] text-[var(--muted)] hover:bg-[var(--hover-bg)]',
          )}
        >
          <Filter className="h-3.5 w-3.5" />
          Фильтры
          {activeFilters > 0 && (
            <span className="rounded-full bg-[var(--accent)] px-1.5 text-[10px] font-medium text-white">{activeFilters}</span>
          )}
        </button>
      </div>

      {/* Filters row */}
      {showFilters && (
        <div className="mt-2 flex flex-wrap gap-2 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
          <FilterSelect label="Статус" value={filterColumn} onChange={setFilterColumn}>
            <option value="all">Все</option>
            {columns.sort((a, b) => a.position - b.position).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </FilterSelect>
          <FilterSelect label="Приоритет" value={filterPriority} onChange={setFilterPriority}>
            <option value="all">Все</option>
            <option value="urgent">Срочный</option>
            <option value="high">Высокий</option>
            <option value="medium">Средний</option>
            <option value="low">Низкий</option>
          </FilterSelect>
          <FilterSelect label="Спринт" value={filterSprint} onChange={setFilterSprint}>
            <option value="all">Все</option>
            <option value="backlog">Бэклог</option>
            {sprints.filter((s) => s.status !== 'completed').map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </FilterSelect>
          <FilterSelect label="Исполнитель" value={filterAssignee} onChange={setFilterAssignee}>
            <option value="all">Все</option>
            <option value="none">Без исполнителя</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </FilterSelect>
          {activeFilters > 0 && (
            <button
              onClick={() => { setFilterPriority('all'); setFilterColumn('all'); setFilterSprint('all'); setFilterAssignee('all'); }}
              className="self-end text-xs text-[var(--accent)] hover:underline"
            >
              Сбросить
            </button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <Th className="text-left w-24">ID</Th>
              <Th onClick={() => toggleSort('title')} className="text-left">
                Заголовок {renderSortIcon('title')}
              </Th>
              <Th className="text-left w-28">Статус</Th>
              <Th onClick={() => toggleSort('assignee')} className="text-left w-36">
                Исполнитель {renderSortIcon('assignee')}
              </Th>
              <Th onClick={() => toggleSort('deadline')} className="text-left w-28">
                Дедлайн {renderSortIcon('deadline')}
              </Th>
              <Th onClick={() => toggleSort('updatedAt')} className="text-left w-28">
                Обновлена {renderSortIcon('updatedAt')}
              </Th>
              <Th className="text-left w-28">Спринт</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((task) => {
              const col = columns.find((c) => c.id === task.columnId);
              const sprint = sprints.find((s) => s.id === task.sprintId);

              return (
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
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    {col && (
                      <span className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                        <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: col.color ?? '#91918e' }} />
                        {col.name}
                      </span>
                    )}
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
                  <td className="py-2.5 pr-4 text-xs text-[var(--muted)]">
                    {task.deadline ? formatDate(task.deadline) : '—'}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-[var(--muted)]">
                    {task.updatedAt ? formatDate(task.updatedAt) : '—'}
                  </td>
                  <td className="py-2.5 text-xs text-[var(--muted)]">
                    {sprint?.name ?? 'Бэклог'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="flex h-32 items-center justify-center text-sm text-[var(--muted)]">
            {search || activeFilters > 0 ? 'Ничего не найдено' : 'Задач пока нет'}
          </div>
        )}
      </div>

      <TaskPanel
        task={selectedTask}
        projectId={projectId}
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        onUpdate={(taskId, data) => {
          updateTask(taskId, data);
          setSelectedTask((prev) => prev && prev.id === taskId ? { ...prev, ...data } as TaskData : prev);
        }}
        members={members}
        sprints={sprints}
        columns={columns}
      />
    </div>
  );
}

function Th({ children, onClick, className }: { children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <th
      onClick={onClick}
      className={cn(
        'pb-2 text-xs font-medium uppercase tracking-wider text-[var(--muted)]',
        onClick && 'cursor-pointer select-none hover:text-[var(--foreground)]',
        className,
      )}
    >
      {children}
    </th>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-[var(--muted)]">{label}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
      >
        {children}
      </select>
    </div>
  );
}
