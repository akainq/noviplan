import { cn } from '@/lib/utils';
import { AlertTriangle, ArrowUp, ArrowDown, Minus } from 'lucide-react';

type Priority = 'low' | 'medium' | 'high' | 'urgent';

const priorityConfig: Record<Priority, { label: string; className: string; icon: React.ComponentType<{ className?: string }> }> = {
  low: {
    label: 'Низкий',
    className: 'text-[#91918e] bg-[#f1f1ef]',
    icon: ArrowDown,
  },
  medium: {
    label: 'Средний',
    className: 'text-[#527CCA] bg-[#D3E5EF]',
    icon: Minus,
  },
  high: {
    label: 'Высокий',
    className: 'text-[#C77D2E] bg-[#FADEC9]',
    icon: ArrowUp,
  },
  urgent: {
    label: 'Срочный',
    className: 'text-[#C4554D] bg-[#FFE2DD]',
    icon: AlertTriangle,
  },
};

interface PriorityBadgeProps {
  priority: Priority;
  showLabel?: boolean;
  className?: string;
}

export function PriorityBadge({ priority, showLabel = false, className }: PriorityBadgeProps) {
  const config = priorityConfig[priority];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium',
        config.className,
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {showLabel && config.label}
    </span>
  );
}
