'use client';

import { Check, Circle, Clock, Eye, Loader2 } from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';
import type { MessageKey } from '@/lib/i18n/messages';

interface IdeaTaskItemProps {
  task: IdeaTaskData;
  onStatusToggle: () => void;
  onClick: () => void;
}

const STATUS_ICONS = {
  todo: Circle,
  in_progress: Clock,
  review: Eye,
  done: Check,
};

type AgentStatusKey = 'queued' | 'running' | 'done' | 'failed';
const AGENT_STATUS_KEYS: Record<AgentStatusKey, MessageKey> = {
  queued: 'ideas.agentStatusQueued',
  running: 'ideas.agentStatusRunning',
  done: 'ideas.agentStatusDone',
  failed: 'ideas.agentStatusFailed',
};

export function IdeaTaskItem({ task, onStatusToggle, onClick }: IdeaTaskItemProps) {
  const { t } = useLocale();
  const status = task.status ?? 'todo';
  const StatusIcon = STATUS_ICONS[status] ?? Circle;
  const isDone = status === 'done';

  return (
    <div
      className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-[var(--hover-bg)] cursor-pointer"
      onClick={onClick}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onStatusToggle(); }}
        className={cn(
          'flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border transition-colors',
          isDone
            ? 'border-[#10B981] bg-[#10B981] text-white'
            : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)]',
        )}
      >
        <StatusIcon className="h-3 w-3" />
      </button>

      <span className={cn('flex-1 text-sm text-[var(--foreground)]', isDone && 'line-through opacity-60')}>
        {task.title}
      </span>

      {task.executorType === 'agent' && (
        <span className="flex items-center gap-1 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">
          {(task.agentStatus === 'queued' || task.agentStatus === 'running') && (
            <Loader2 className="h-3 w-3 animate-spin" />
          )}
          {task.agentStatus && task.agentStatus !== 'idle'
            ? t(AGENT_STATUS_KEYS[task.agentStatus as AgentStatusKey] ?? 'ideas.executorAgent')
            : t('ideas.executorAgent')}
        </span>
      )}

      {task.priority && <PriorityBadge priority={task.priority} />}

      {task.assignee && (
        <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="sm" />
      )}
    </div>
  );
}
