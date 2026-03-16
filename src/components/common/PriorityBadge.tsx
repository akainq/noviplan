import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';

type Priority = 'low' | 'medium' | 'high' | 'urgent';

const priorityConfig: Record<
  Priority,
  { labelKey: 'priority.low' | 'priority.medium' | 'priority.high' | 'priority.urgent'; color: string; badgeClass: string }
> = {
  low: {
    labelKey: 'priority.low',
    color: '#91918e',
    badgeClass: 'text-[#91918e] bg-[#f1f1ef]',
  },
  medium: {
    labelKey: 'priority.medium',
    color: '#527CCA',
    badgeClass: 'text-[#527CCA] bg-[#D3E5EF]',
  },
  high: {
    labelKey: 'priority.high',
    color: '#D07828',
    badgeClass: 'text-[#D07828] bg-[#FADEC9]',
  },
  urgent: {
    labelKey: 'priority.urgent',
    color: '#C4554D',
    badgeClass: 'text-[#C4554D] bg-[#FFE2DD]',
  },
};

// Triangular pennant flag — pole on left, triangle pointing right
function FlagIcon({ color, size = 12 }: { color: string; size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 14 / 12)}
      viewBox="0 0 12 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* pole */}
      <line
        x1="2"
        y1="0.5"
        x2="2"
        y2="13.5"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* triangular flag */}
      <path d="M2 1.5 L11.5 5.5 L2 9.5 Z" fill={color} />
    </svg>
  );
}

interface PriorityBadgeProps {
  priority: Priority;
  showLabel?: boolean;
  className?: string;
}

export function PriorityBadge({ priority, showLabel = false, className }: PriorityBadgeProps) {
  const { t } = useLocale();
  const config = priorityConfig[priority];
  const label = t(config.labelKey);

  if (showLabel) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs font-medium',
          config.badgeClass,
          className,
        )}
      >
        <FlagIcon color={config.color} size={11} />
        {label}
      </span>
    );
  }

  // Compact — just the icon, no background pill
  return (
    <span className={cn('inline-flex items-center', className)} title={label}>
      <FlagIcon color={config.color} size={12} />
    </span>
  );
}
