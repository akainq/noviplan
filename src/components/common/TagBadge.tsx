import { cn } from '@/lib/utils';

interface TagBadgeProps {
  name: string;
  color?: string | null;
  className?: string;
  onRemove?: () => void;
}

const tagColors: Record<string, string> = {
  '#3B82F6': 'bg-[#D3E5EF] text-[#527CCA]',
  '#10B981': 'bg-[#DBEDDB] text-[#4D7C55]',
  '#F59E0B': 'bg-[#FADEC9] text-[#C77D2E]',
  '#EF4444': 'bg-[#FFE2DD] text-[#C4554D]',
  '#8B5CF6': 'bg-[#E8DEEE] text-[#7B5EA7]',
  '#EC4899': 'bg-[#F5E0E9] text-[#B44E7E]',
};

export function TagBadge({ name, color, className, onRemove }: TagBadgeProps) {
  const colorClass = color && tagColors[color] ? tagColors[color] : 'bg-[#f1f1ef] text-[#91918e]';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-medium',
        colorClass,
        className,
      )}
    >
      {color && !tagColors[color] && (
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      {name}
      {onRemove && (
        <button
          onClick={onRemove}
          className="ml-0.5 opacity-50 transition-opacity hover:opacity-100"
        >
          ×
        </button>
      )}
    </span>
  );
}
