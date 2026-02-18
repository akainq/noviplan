'use client';

import { cn } from '@/lib/utils';
import type { SprintData } from '@/components/sprint/SprintCard';

const STATUS_COLORS: Record<SprintData['status'], { bg: string; text: string; border: string }> = {
  planning:  { bg: 'bg-[#f1f1ef]', text: 'text-[#91918e]', border: 'border-[#d8d8d5]' },
  active:    { bg: 'bg-[#D3E5EF]', text: 'text-[#527CCA]', border: 'border-[#a8cfe0]' },
  completed: { bg: 'bg-[#DBEDDB]', text: 'text-[#4D7C55]', border: 'border-[#b5d6b7]' },
};

interface TimelineBarProps {
  sprint: SprintData;
  left: number;
  width: number;
  top: number;
  height: number;
}

export function TimelineBar({ sprint, left, width, top, height }: TimelineBarProps) {
  const colors = STATUS_COLORS[sprint.status];

  return (
    <div
      className={cn(
        'absolute flex items-center rounded-md border px-2 overflow-hidden cursor-default transition-shadow hover:shadow-sm',
        colors.bg,
        colors.border,
      )}
      style={{
        left,
        width,
        top: top + 6,
        height: height - 12,
      }}
      title={`${sprint.name}${sprint.startDate && sprint.endDate ? `: ${sprint.startDate} — ${sprint.endDate}` : ''}`}
    >
      <span className={cn('text-xs font-medium truncate', colors.text)}>
        {sprint.name}
      </span>
    </div>
  );
}
