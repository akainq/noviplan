'use client';

import { ListTodo, Plus } from 'lucide-react';
import { IdeaTaskItem } from './IdeaTaskItem';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';

interface IdeaTaskListProps {
  tasks: IdeaTaskData[];
  onStatusToggle: (taskId: string, currentStatus: string) => void;
  onTaskClick: (task: IdeaTaskData) => void;
  onAddTask: () => void;
}

const STATUS_CYCLE = ['todo', 'in_progress', 'review', 'done'] as const;

export function IdeaTaskList({ tasks, onStatusToggle, onTaskClick, onAddTask }: IdeaTaskListProps) {
  const { t } = useLocale();

  function handleToggle(taskId: string, currentStatus: string) {
    const idx = STATUS_CYCLE.indexOf(currentStatus as typeof STATUS_CYCLE[number]);
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    onStatusToggle(taskId, next);
  }

  return (
    <div className="border-t border-[var(--border)] pt-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          <ListTodo className="h-3.5 w-3.5" />
          {t('ideas.tasks')} ({tasks.length})
        </h3>
        <button
          onClick={onAddTask}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--accent)] hover:bg-[var(--hover-bg)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('ideas.newTask')}
        </button>
      </div>

      <div className="space-y-0.5">
        {tasks.map((task) => (
          <IdeaTaskItem
            key={task.id}
            task={task}
            onStatusToggle={() => handleToggle(task.id, task.status ?? 'todo')}
            onClick={() => onTaskClick(task)}
          />
        ))}
      </div>

      {tasks.length === 0 && (
        <div className="flex h-16 items-center justify-center text-xs text-[var(--muted)]">
          {t('ideas.noIdeas')}
        </div>
      )}
    </div>
  );
}
