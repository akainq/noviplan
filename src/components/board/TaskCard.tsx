'use client';

import { useDraggable } from '@dnd-kit/core';
import { Calendar, Play, Pause, Timer, Bot, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Avatar } from '@/components/common/Avatar';
import { TagBadge } from '@/components/common/TagBadge';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/utils';
import { formatEstimate, type EstimateUnit } from '@/lib/estimate';
import { computeTrackedSeconds, formatTrackedTime } from '@/lib/time-tracking';
import { useLocale } from '@/components/i18n/LocaleProvider';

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
  executorType?: string | null;
  agentSkillId?: string | null;
  agentStatus?: string | null;
  agentResult?: string | null;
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

const STICKY_COLORS = [
  '#FAE76B', // yellow
  '#98D98E', // green
  '#F9C0CB', // pink
  '#9ECFED', // blue
  '#FFCB9A', // orange
  '#C5B3F0', // lavender
  '#A0E8D5', // teal
];

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (Math.imul(31, h) + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function hasDescriptionContent(html: string | null | undefined): boolean {
  if (!html) return false;
  const text = html.replace(/<[^>]*>/g, '').trim();
  return text.length > 0 || /<img/i.test(html);
}

function getCardMeta(taskId: string): { bg: string; rotate: number } {
  const h = hashId(taskId);
  return {
    bg: STICKY_COLORS[h % STICKY_COLORS.length],
    rotate: (h % 9) - 4, // -4 to +4 degrees
  };
}

export function TaskCard({ task, onClick, isDragOverlay, onTimerToggle }: TaskCardProps) {
  const { locale } = useLocale();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { type: 'task', task },
    disabled: isDragOverlay,
  });

  const { bg, rotate } = getCardMeta(task.id);
  const seconds = computeTrackedSeconds(
    task.trackedSeconds ?? 0,
    !!task.isTimerRunning,
    task.timerStartedAt ?? null,
  );
  const hasTrackedTime = seconds > 0 || task.isTimerRunning;

  return (
    <div
      ref={!isDragOverlay ? setNodeRef : undefined}
      {...(!isDragOverlay ? { ...attributes, ...listeners } : {})}
      className={cn(
        'group relative w-full cursor-grab select-none rounded-sm',
        // square aspect ratio — bottom portion is intentionally empty "paper"
        'aspect-square',
        isDragging && 'opacity-20',
        isDragOverlay && 'cursor-grabbing',
      )}
      style={{
        backgroundColor: bg,
        transform: `rotate(${isDragOverlay ? rotate + 2 : rotate}deg)`,
        boxShadow: isDragOverlay
          ? '6px 10px 24px rgba(0,0,0,0.3)'
          : '3px 4px 10px rgba(0,0,0,0.16)',
        transition: 'box-shadow 0.15s ease, transform 0.15s ease',
        padding: '12px',
      }}
      onClick={!isDragging ? onClick : undefined}
    >
      {/* assignee pinned top-right */}
      {task.assignee && (
        <div className="absolute right-2.5 top-2.5">
          <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="sm" />
        </div>
      )}

      {/* slug */}
      {task.slug && (
        <span className="mb-1 block text-[10px] font-bold tracking-wider opacity-40">
          {task.slug}
        </span>
      )}

      {/* title */}
      <p className="pr-6 text-sm font-medium leading-snug text-gray-800">{task.title}</p>

      {/* tags — directly below title */}
      {task.tags && task.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <TagBadge key={tag.id} name={tag.name} color={tag.color} />
          ))}
        </div>
      )}

      {/* agent status badge */}
      {task.executorType === 'agent' && (
        <div className="mt-2 flex items-center gap-1">
          {task.agentStatus === 'running' || task.agentStatus === 'queued' ? (
            <span className="flex items-center gap-0.5 rounded bg-purple-200/80 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
              Agent
            </span>
          ) : task.agentStatus === 'done' ? (
            <span className="flex items-center gap-0.5 rounded bg-green-200/80 px-1.5 py-0.5 text-[10px] font-medium text-green-700">
              <CheckCircle2 className="h-2.5 w-2.5" />
              Agent
            </span>
          ) : task.agentStatus === 'failed' ? (
            <span className="flex items-center gap-0.5 rounded bg-red-200/80 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
              <XCircle className="h-2.5 w-2.5" />
              Agent
            </span>
          ) : (
            <span className="flex items-center gap-0.5 rounded bg-purple-100/80 px-1.5 py-0.5 text-[10px] font-medium text-purple-600">
              <Bot className="h-2.5 w-2.5" />
              Agent
            </span>
          )}
        </div>
      )}

      {/* priority / estimate / deadline / timer — all in top content zone */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {task.priority && <PriorityBadge priority={task.priority} />}

        {task.estimateValue && task.estimateUnit && (
          <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px] font-medium text-gray-700">
            {formatEstimate(task.estimateValue, task.estimateUnit, locale)}
          </span>
        )}

        {task.deadline && (
          <span className="flex items-center gap-0.5 text-[10px] text-gray-600">
            <Calendar className="h-2.5 w-2.5" />
            {formatDate(task.deadline, locale)}
          </span>
        )}

        {hasTrackedTime && (
          <span
            className={cn(
              'flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-medium',
              task.isTimerRunning ? 'bg-black/15 text-gray-800' : 'bg-black/10 text-gray-600',
            )}
          >
            <Timer className="h-2.5 w-2.5" />
            {formatTrackedTime(seconds, locale)}
            {task.isTimerRunning && <span className="animate-pulse">●</span>}
          </span>
        )}

        {onTimerToggle && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onTimerToggle(task.id, task.isTimerRunning ? 'pause' : 'resume');
            }}
            className={cn(
              'rounded p-0.5 transition-opacity hover:bg-black/10',
              !hasTrackedTime && !task.isTimerRunning && 'opacity-0 group-hover:opacity-100',
            )}
          >
            {task.isTimerRunning ? (
              <Pause className="h-3 w-3 text-gray-700" />
            ) : (
              <Play className="h-3 w-3 text-gray-600" />
            )}
          </button>
        )}
      </div>

      {/* description preview — truncated with fade, images scaled */}
      {hasDescriptionContent(task.description) && (
        <div
          className="task-card-desc mt-2"
          dangerouslySetInnerHTML={{ __html: task.description! }}
          style={{
            maxHeight: '64px',
            overflow: 'hidden',
            maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)',
          }}
        />
      )}

      {/* remaining area is intentionally empty sticky-note "paper" */}
    </div>
  );
}
