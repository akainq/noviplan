'use client';

import { useMemo, useState, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  rectIntersection,
  useSensor,
  useSensors,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Plus, Bot, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import type { MessageKey } from '@/lib/i18n/messages';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';

const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done'] as const;

const STATUS_COLORS: Record<string, string> = {
  todo: '#91918e',
  in_progress: '#3B82F6',
  review: '#F59E0B',
  done: '#10B981',
};

const STATUS_LABELS: Record<string, MessageKey> = {
  todo: 'ideas.taskStatusTodo',
  in_progress: 'ideas.taskStatusInProgress',
  review: 'ideas.taskStatusReview',
  done: 'ideas.taskStatusDone',
};

interface IdeaTaskBoardProps {
  tasks: IdeaTaskData[];
  onTaskMove: (taskId: string, status: IdeaTaskData['status'], position: number) => void;
  onTaskClick: (task: IdeaTaskData) => void;
  onAddTask: () => void;
}

export function IdeaTaskBoard({ tasks, onTaskMove, onTaskClick, onAddTask }: IdeaTaskBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const { t } = useLocale();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const activeTask = useMemo(
    () => (activeId ? tasks.find((task) => task.id === activeId) ?? null : null),
    [activeId, tasks],
  );

  const tasksByStatus = useMemo(() => {
    const map: Record<string, IdeaTaskData[]> = {};
    for (const status of TASK_STATUSES) map[status] = [];
    for (const task of tasks) {
      const status = task.status ?? 'todo';
      if (map[status]) map[status].push(task);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.position - b.position);
    }
    return map;
  }, [tasks]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const draggedId = active.id as string;
    const overId = over.id as string;
    const draggedTask = tasks.find((task) => task.id === draggedId);
    if (!draggedTask) return;

    const isStatus = TASK_STATUSES.includes(overId as (typeof TASK_STATUSES)[number]);
    const overTask = tasks.find((task) => task.id === overId);

    let targetStatus: IdeaTaskData['status'];
    if (isStatus) {
      targetStatus = overId as IdeaTaskData['status'];
    } else if (overTask) {
      targetStatus = overTask.status ?? 'todo';
    } else {
      return;
    }

    const targetTasks = (tasksByStatus[targetStatus ?? 'todo'] ?? []).filter(
      (task) => task.id !== draggedId,
    );

    let newPosition = targetTasks.length;
    if (overTask && overTask.id !== draggedId) {
      const idx = targetTasks.findIndex((task) => task.id === overId);
      newPosition = idx >= 0 ? idx : targetTasks.length;
    }

    if (draggedTask.status !== targetStatus || draggedTask.position !== newPosition) {
      onTaskMove(draggedId, targetStatus, newPosition);
    }
  }, [onTaskMove, tasks, tasksByStatus]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="border-t border-[var(--border)] pt-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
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

        <div className="flex gap-3 overflow-x-auto pb-3">
          {TASK_STATUSES.map((status) => (
            <IdeaTaskColumn
              key={status}
              status={status}
              tasks={tasksByStatus[status] ?? []}
              onTaskClick={onTaskClick}
            />
          ))}
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? <IdeaTaskCard task={activeTask} isDragOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}

function IdeaTaskColumn({
  status,
  tasks,
  onTaskClick,
}: {
  status: string;
  tasks: IdeaTaskData[];
  onTaskClick: (task: IdeaTaskData) => void;
}) {
  const { t } = useLocale();
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { type: 'status', status } });
  const color = STATUS_COLORS[status] ?? '#91918e';

  return (
    <div className="w-64 flex-shrink-0 rounded-lg p-2" style={{ backgroundColor: `${color}0D` }}>
      <div className="mb-2 flex items-center gap-2 px-1">
        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
        <h4 className="text-xs font-medium text-[var(--foreground)]">{t(STATUS_LABELS[status])}</h4>
        <span className="rounded-full px-1.5 text-[10px] font-medium" style={{ backgroundColor: `${color}1A`, color }}>
          {tasks.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={cn('min-h-24 space-y-2 rounded-md p-1', isOver && 'ring-2 ring-inset')}
        style={isOver ? { backgroundColor: `${color}1A`, borderColor: color } : undefined}
      >
        {tasks.map((task) => (
          <IdeaTaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
        ))}
      </div>
    </div>
  );
}

const SKILL_SHORT: Record<string, MessageKey> = {
  'manager.core.brainstorm': 'ideas.agentSkillBrainstorm',
  'manager.core.plan': 'ideas.agentSkillPlan',
  'manager.core.execute': 'ideas.agentSkillExecute',
};

function AgentStatusIcon({ status }: { status: string | null | undefined }) {
  if (status === 'queued' || status === 'running') {
    return <Loader2 className="h-3 w-3 animate-spin text-purple-500" />;
  }
  if (status === 'done') {
    return <CheckCircle2 className="h-3 w-3 text-emerald-500" />;
  }
  if (status === 'failed') {
    return <XCircle className="h-3 w-3 text-red-500" />;
  }
  return null;
}

function IdeaTaskCard({
  task,
  onClick,
  isDragOverlay,
}: {
  task: IdeaTaskData;
  onClick?: () => void;
  isDragOverlay?: boolean;
}) {
  const { t } = useLocale();
  const isAgent = task.executorType === 'agent';

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full rounded-md border bg-white px-2.5 py-2 text-left transition-colors hover:bg-[var(--hover-bg)]',
        isAgent ? 'border-purple-200' : 'border-[var(--border)]',
        isDragOverlay && 'shadow-lg',
      )}
    >
      <div className="flex items-start gap-1.5">
        {isAgent && <Bot className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-purple-500" />}
        <span className="text-sm font-medium text-[var(--foreground)]">{task.title}</span>
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        {isAgent && (
          <span className="flex items-center gap-1 rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">
            <AgentStatusIcon status={task.agentStatus} />
            {task.agentSkillId && SKILL_SHORT[task.agentSkillId]
              ? t(SKILL_SHORT[task.agentSkillId])
              : t('ideas.executorAgent')}
          </span>
        )}
        {task.priority ? <PriorityBadge priority={task.priority} /> : null}
        <div className="flex-1" />
        {task.assignee ? <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="sm" /> : null}
      </div>
    </button>
  );
}
