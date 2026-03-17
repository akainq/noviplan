'use client';

import { useDraggable } from '@dnd-kit/core';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Avatar } from '@/components/common/Avatar';
import { cn } from '@/lib/utils';
import type { IdeaData } from '@/hooks/useIdeas';

interface IdeaCardProps {
  idea: IdeaData;
  onClick?: () => void;
  isDragOverlay?: boolean;
}

export function IdeaCard({ idea, onClick, isDragOverlay }: IdeaCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: idea.id,
    data: { type: 'idea', idea },
    disabled: isDragOverlay,
  });

  return (
    <div
      ref={!isDragOverlay ? setNodeRef : undefined}
      {...(!isDragOverlay ? { ...attributes, ...listeners } : {})}
      className={cn(
        'group cursor-grab select-none rounded-lg border border-[var(--border)] bg-white p-3 shadow-sm transition-shadow hover:shadow-md',
        isDragging && 'opacity-30',
        isDragOverlay && 'cursor-grabbing shadow-lg',
      )}
      onClick={!isDragging ? onClick : undefined}
    >
      {idea.slug && (
        <span className="mb-1 block text-[10px] font-bold tracking-wider text-[var(--muted)]">
          {idea.slug}
        </span>
      )}

      <p className="text-sm font-medium leading-snug text-[var(--foreground)]">{idea.title}</p>

      <div className="mt-2 flex items-center gap-1.5">
        {idea.priority && <PriorityBadge priority={idea.priority} />}
        {idea.author && (
          <Avatar name={idea.author.name} avatarUrl={idea.author.avatarUrl} size="sm" />
        )}
      </div>
    </div>
  );
}
