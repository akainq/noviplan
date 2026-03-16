'use client';

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { TaskCard, type TaskData } from './TaskCard';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';

export interface ColumnData {
  id: string;
  name: string;
  color?: string | null;
  columnType?: 'todo' | 'in_progress' | 'done';
  position: number;
}

interface ColumnProps {
  column: ColumnData;
  tasks: TaskData[];
  onAddTask?: () => void;
  onTaskClick?: (task: TaskData) => void;
  onTimerToggle?: (taskId: string, action: 'pause' | 'resume') => void;
}

export const Column = React.memo(function Column({
  column,
  tasks,
  onAddTask,
  onTaskClick,
  onTimerToggle,
}: ColumnProps) {
  const { t } = useLocale();
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'column', column },
  });

  const baseColor = column.color ?? '#91918e';

  return (
    <div
      className="flex h-full w-72 flex-shrink-0 flex-col rounded-lg p-2"
      style={{ backgroundColor: `${baseColor}0D` }}
    >
      <div className="flex items-center gap-2 px-1 pb-2">
        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: baseColor }} />
        <h3 className="text-sm font-medium text-[var(--foreground)]">{column.name}</h3>
        <span
          className="rounded-full px-1.5 text-xs font-medium"
          style={{ backgroundColor: `${baseColor}1A`, color: baseColor }}
        >
          {tasks.length}
        </span>
        <div className="flex-1" />
        <button
          onClick={onAddTask}
          className="rounded p-0.5 text-[var(--muted)] transition-colors hover:bg-white/60 hover:text-[var(--foreground)]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 overflow-y-auto overflow-x-hidden rounded-md pb-4',
          isOver && 'ring-2 ring-inset',
        )}
        style={isOver ? { backgroundColor: `${baseColor}1A`, borderColor: baseColor } : undefined}
      >
        {/* inner wrapper with horizontal padding to absorb card rotation overflow */}
        <div className="px-8 pt-3">
          {tasks.map((task, index) => (
            <div
              key={task.id}
              className="relative transition-transform duration-150 hover:-translate-y-2 hover:z-50"
              style={{
                // margin-top % is relative to containing block width = card width = card height (aspect-square)
                // so -35% = 35% of card height overlap, leaving top 65% (content + description zone) always visible
                marginTop: index === 0 ? 0 : '-35%',
                zIndex: index + 1,
              }}
            >
              <TaskCard
                task={task}
                onClick={() => onTaskClick?.(task)}
                onTimerToggle={onTimerToggle}
              />
            </div>
          ))}

          {tasks.length === 0 && (
            <div className="flex h-16 items-center justify-center rounded-md border border-dashed border-[var(--border)] text-xs text-[var(--muted)]">
              {t('column.dropTaskHere')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
