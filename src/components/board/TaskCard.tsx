'use client';

import { useDraggable } from '@dnd-kit/core';
import { GripVertical, Calendar } from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Avatar } from '@/components/common/Avatar';
import { TagBadge } from '@/components/common/TagBadge';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/utils';
import { formatEstimate, type EstimateUnit } from '@/lib/estimate';
import { computeTrackedSeconds, formatTrackedTime } from '@/lib/time-tracking';
import { Play, Pause, Timer } from 'lucide-react';

export interface TaskData {
  id: string;
  number?: number;
  slug?: string;
  projectId: string;
  title: string;
  description?: string | null;
  priority?: 'low' | 'medium' | 'high' | 'urgent' | null;
  deadline?: string | null;
  columnId: string;
  sprintId?: string | null;
  assigneeId?: string | null;
  position: number;
  estimateValue?: string | number | null;
  estimateUnit?: EstimateUnit | null;
  trackedSeconds?: number;
  isTimerRunning?: boolean;
  timerStartedAt?: string | null;
  assignee?: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;
  tags?: { id: string; name: string; color?: string | null }[];
  createdAt?: string;
  updatedAt?: string;
}

interface TaskCardProps {
  task: TaskData;
  projectId?: string;
  onClick?: () => void;
  isDragOverlay?: boolean;
  onTimerToggle?: (taskId: string, action: 'pause' | 'resume') => void;
}

export function TaskCard({ task, onClick, isDragOverlay, onTimerToggle }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    isDragging,
  } = useDraggable({
    id: task.id,
    data: { type: 'task', task },
    disabled: isDragOverlay,
  });

  return (
    <div
      ref={!isDragOverlay ? setNodeRef : undefined}
      className={cn(
        'group cursor-pointer rounded-md border border-[var(--border)] bg-white px-3 py-2.5 shadow-sm transition-shadow hover:shadow-md',
        isDragging && 'opacity-30',
        isDragOverlay && 'shadow-lg rotate-1',
      )}
      onClick={!isDragging ? onClick : undefined}
    >
      <div className="flex items-start gap-1.5">
        <button
          {...attributes}
          {...listeners}
          className="mt-0.5 cursor-grab text-[var(--muted)] opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        <div className="min-w-0 flex-1">
          {task.slug && (
            <span className="text-[11px] font-medium text-[var(--accent)]">{task.slug}</span>
          )}
          <p className="text-sm text-[var(--foreground)]">{task.title}</p>

          {task.tags && task.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {task.tags.map((tag) => (
                <TagBadge key={tag.id} name={tag.name} color={tag.color} />
              ))}
            </div>
          )}

          <div className="mt-2 flex items-center gap-2">
            {task.priority && <PriorityBadge priority={task.priority} />}

            {task.estimateValue && task.estimateUnit && (
              <span className="rounded bg-[#f1f1ef] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                {formatEstimate(task.estimateValue, task.estimateUnit)}
              </span>
            )}

            {task.deadline && (
              <span className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
                <Calendar className="h-3 w-3" />
                {formatDate(task.deadline)}
              </span>
            )}

            {/* Timer display + pause/resume */}
            {(() => {
              const seconds = computeTrackedSeconds(task.trackedSeconds ?? 0, !!task.isTimerRunning, task.timerStartedAt ?? null);
              const hasTime = seconds > 0 || task.isTimerRunning;

              return (
                <>
                  {hasTime && (
                    <span className={cn(
                      'flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium',
                      task.isTimerRunning ? 'bg-[#D3E5EF] text-[#527CCA]' : 'bg-[#f1f1ef] text-[var(--muted)]',
                    )}>
                      <Timer className="h-3 w-3" />
                      {formatTrackedTime(seconds)}
                      {task.isTimerRunning && <span className="animate-pulse">●</span>}
                    </span>
                  )}

                  {onTimerToggle && task.isTimerRunning && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onTimerToggle(task.id, 'pause'); }}
                      className="rounded p-0.5 text-[#527CCA] hover:bg-[#D3E5EF]"
                      title="Пауза"
                    >
                      <Pause className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {onTimerToggle && !task.isTimerRunning && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onTimerToggle(task.id, 'resume'); }}
                      className={cn(
                        'rounded p-0.5 hover:bg-[#D3E5EF] hover:text-[#527CCA]',
                        hasTime
                          ? 'text-[var(--muted)] opacity-0 group-hover:opacity-100'
                          : 'text-[var(--muted)] opacity-0 group-hover:opacity-100',
                      )}
                      title="Запустить таймер"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              );
            })()}

            <div className="flex-1" />

            {task.assignee && (
              <Avatar
                name={task.assignee.name}
                avatarUrl={task.assignee.avatarUrl}
                size="sm"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
