import Image from 'next/image';
import { cn } from '@/lib/utils';

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  sm: 'h-5 w-5 text-[9px]',
  md: 'h-6 w-6 text-[10px]',
  lg: 'h-8 w-8 text-xs',
};

const sizePixels = {
  sm: 20,
  md: 24,
  lg: 32,
};

const colors = [
  'bg-orange-200 text-orange-700',
  'bg-blue-200 text-blue-700',
  'bg-green-200 text-green-700',
  'bg-pink-200 text-pink-700',
  'bg-purple-200 text-purple-700',
  'bg-yellow-200 text-yellow-700',
  'bg-teal-200 text-teal-700',
  'bg-red-200 text-red-700',
];

function getColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function Avatar({ name, avatarUrl, size = 'md', className }: AvatarProps) {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={name}
        width={sizePixels[size]}
        height={sizePixels[size]}
        unoptimized
        className={cn('rounded-full object-cover', sizeMap[size], className)}
      />
    );
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full font-medium',
        sizeMap[size],
        getColor(name),
        className,
      )}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}
