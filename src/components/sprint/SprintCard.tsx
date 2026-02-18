'use client';

import { Calendar, Target, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/utils';

export interface SprintData {
  id: string;
  name: string;
  goal?: string | null;
  status: 'planning' | 'active' | 'completed';
  startDate?: string | null;
  endDate?: string | null;
  taskCount?: number;
}

const statusConfig = {
  planning: { label: 'Планирование', className: 'bg-[#f1f1ef] text-[#91918e]' },
  active: { label: 'Активный', className: 'bg-[#D3E5EF] text-[#527CCA]' },
  completed: { label: 'Завершён', className: 'bg-[#DBEDDB] text-[#4D7C55]' },
};

interface SprintCardProps {
  sprint: SprintData;
  onEdit?: () => void;
  onDelete?: () => void;
  onClick?: () => void;
}

export function SprintCard({ sprint, onEdit, onDelete, onClick }: SprintCardProps) {
  const status = statusConfig[sprint.status];

  return (
    <div className="group rounded-md border border-[var(--border)] bg-white px-4 py-3 transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3
              className="cursor-pointer text-sm font-semibold text-[var(--foreground)] hover:text-[var(--accent)]"
              onClick={onClick}
            >
              {sprint.name}
            </h3>
            <span className={cn('rounded-sm px-1.5 py-0.5 text-xs font-medium', status.className)}>
              {status.label}
            </span>
          </div>

          {sprint.goal && (
            <p className="mt-1 flex items-start gap-1.5 text-sm text-[var(--muted)]">
              <Target className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 opacity-60" />
              {sprint.goal}
            </p>
          )}

          <div className="mt-2 flex items-center gap-4 text-xs text-[var(--muted)]">
            {(sprint.startDate || sprint.endDate) && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 opacity-60" />
                {sprint.startDate ? formatDate(sprint.startDate) : '—'}
                {' → '}
                {sprint.endDate ? formatDate(sprint.endDate) : '—'}
              </span>
            )}
            {sprint.taskCount !== undefined && (
              <span>{sprint.taskCount} задач</span>
            )}
          </div>
        </div>

        <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          {onEdit && (
            <button
              onClick={onEdit}
              className="rounded p-1 text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="rounded p-1 text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
