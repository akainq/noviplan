'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  rectIntersection,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { IdeaCard } from './IdeaCard';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { IdeaData } from '@/hooks/useIdeas';
import type { MessageKey } from '@/lib/i18n/messages';

const BOARD_STATUSES = ['draft', 'evaluating', 'researching', 'decided'] as const;

const STATUS_COLORS: Record<string, string> = {
  draft: '#91918e',
  evaluating: '#3B82F6',
  researching: '#F59E0B',
  decided: '#10B981',
};

const STATUS_LABELS: Record<string, MessageKey> = {
  draft: 'ideas.statusDraft',
  evaluating: 'ideas.statusEvaluating',
  researching: 'ideas.statusResearching',
  decided: 'ideas.statusDecided',
};

interface IdeaBoardProps {
  ideas: IdeaData[];
  onIdeaMove: (ideaId: string, status: string, position: number) => void;
  onIdeaClick: (idea: IdeaData) => void;
  onAddIdea: () => void;
}

export function IdeaBoard({ ideas, onIdeaMove, onIdeaClick, onAddIdea }: IdeaBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const activeIdea = useMemo(
    () => (activeId ? ideas.find((i) => i.id === activeId) ?? null : null),
    [activeId, ideas],
  );

  const ideasByStatus = useMemo(() => {
    const map: Record<string, IdeaData[]> = {};
    for (const status of BOARD_STATUSES) {
      map[status] = [];
    }
    for (const idea of ideas) {
      const s = idea.status ?? 'draft';
      if (map[s]) {
        map[s].push(idea);
      }
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.position - b.position);
    }
    return map;
  }, [ideas]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveId(null);

      const { active, over } = event;
      if (!over) return;

      const draggedId = active.id as string;
      const overId = over.id as string;

      const draggedIdea = ideas.find((i) => i.id === draggedId);
      if (!draggedIdea) return;

      let targetStatus: string;
      const isStatus = BOARD_STATUSES.includes(overId as typeof BOARD_STATUSES[number]);
      const overIdea = ideas.find((i) => i.id === overId);

      if (isStatus) {
        targetStatus = overId;
      } else if (overIdea) {
        targetStatus = overIdea.status ?? 'draft';
      } else {
        return;
      }

      const targetIdeas = (ideasByStatus[targetStatus] ?? []).filter(
        (i) => i.id !== draggedId,
      );

      let newPosition: number;
      if (overIdea && overIdea.id !== draggedId) {
        const idx = targetIdeas.findIndex((i) => i.id === overId);
        newPosition = idx >= 0 ? idx : targetIdeas.length;
      } else {
        newPosition = targetIdeas.length;
      }

      if (draggedIdea.status !== targetStatus || draggedIdea.position !== newPosition) {
        onIdeaMove(draggedId, targetStatus, newPosition);
      }
    },
    [ideas, ideasByStatus, onIdeaMove],
  );

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
  }, []);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex h-full gap-4 overflow-x-auto pb-4">
        {BOARD_STATUSES.map((status) => (
          <IdeaColumn
            key={status}
            status={status}
            ideas={ideasByStatus[status] ?? []}
            onIdeaClick={onIdeaClick}
            onAddIdea={status === 'draft' ? onAddIdea : undefined}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeIdea && <IdeaCard idea={activeIdea} isDragOverlay />}
      </DragOverlay>
    </DndContext>
  );
}

function IdeaColumn({
  status,
  ideas,
  onIdeaClick,
  onAddIdea,
}: {
  status: string;
  ideas: IdeaData[];
  onIdeaClick: (idea: IdeaData) => void;
  onAddIdea?: () => void;
}) {
  const { t } = useLocale();
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { type: 'status', status },
  });

  const color = STATUS_COLORS[status] ?? '#91918e';

  return (
    <div
      className="flex h-full w-72 flex-shrink-0 flex-col rounded-lg p-2"
      style={{ backgroundColor: `${color}0D` }}
    >
      <div className="flex items-center gap-2 px-1 pb-2">
        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
        <h3 className="text-sm font-medium text-[var(--foreground)]">
          {t(STATUS_LABELS[status])}
        </h3>
        <span
          className="rounded-full px-1.5 text-xs font-medium"
          style={{ backgroundColor: `${color}1A`, color }}
        >
          {ideas.length}
        </span>
        <div className="flex-1" />
        {onAddIdea && (
          <button
            onClick={onAddIdea}
            className="rounded p-0.5 text-[var(--muted)] transition-colors hover:bg-white/60 hover:text-[var(--foreground)]"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 space-y-2 overflow-y-auto rounded-md p-1',
          isOver && 'ring-2 ring-inset',
        )}
        style={isOver ? { backgroundColor: `${color}1A`, borderColor: color } : undefined}
      >
        {ideas.map((idea) => (
          <IdeaCard
            key={idea.id}
            idea={idea}
            onClick={() => onIdeaClick(idea)}
          />
        ))}

        {ideas.length === 0 && (
          <div className="flex h-16 items-center justify-center rounded-md border border-dashed border-[var(--border)] text-xs text-[var(--muted)]">
            {t('column.dropTaskHere')}
          </div>
        )}
      </div>
    </div>
  );
}
