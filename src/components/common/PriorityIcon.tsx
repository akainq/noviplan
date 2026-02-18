import { cn } from '@/lib/utils';

type Priority = 'low' | 'medium' | 'high' | 'urgent';

const config: Record<Priority, { letter: string; bg: string; text: string }> = {
  low: { letter: 'Н', bg: '#e8e8e5', text: '#91918e' },
  medium: { letter: 'О', bg: '#D3E5EF', text: '#527CCA' },
  high: { letter: 'В', bg: '#FADEC9', text: '#C77D2E' },
  urgent: { letter: 'К', bg: '#FFE2DD', text: '#C4554D' },
};

interface PriorityIconProps {
  priority: Priority;
  className?: string;
}

export function PriorityIcon({ priority, className }: PriorityIconProps) {
  const c = config[priority];

  return (
    <span
      className={cn(
        'inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-[11px] font-bold',
        className,
      )}
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      {c.letter}
    </span>
  );
}
