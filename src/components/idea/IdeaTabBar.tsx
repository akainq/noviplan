'use client';

import { cn } from '@/lib/utils';

export interface IdeaTabItem {
  id: string;
  label: string;
  count?: number;
  pulse?: boolean;
}

interface IdeaTabBarProps {
  tabs: IdeaTabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
}

export function IdeaTabBar({ tabs, activeTab, onChange }: IdeaTabBarProps) {
  return (
    <div className="border-b border-[var(--border)]">
      <div className="flex flex-wrap items-center gap-1">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'border-[var(--accent)] text-[var(--foreground)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)]',
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                    isActive
                      ? 'bg-[var(--hover-bg)] text-[var(--foreground)]'
                      : 'bg-[var(--sidebar-bg)] text-[var(--muted)]',
                  )}
                >
                  {tab.count}
                </span>
              )}
              {tab.pulse && (
                <span className="absolute right-1 top-1.5 inline-flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
