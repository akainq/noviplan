'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Bot,
  Search,
  ChevronDown,
  Lightbulb,
  ListChecks,
  BarChart3,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';

interface SkillData {
  id: string;
  category: string;
  nameRu: string;
  nameEn: string;
  descriptionRu: string;
  descriptionEn: string;
  icon: string;
}

interface SkillsResponse {
  categories: Record<string, { nameRu: string; nameEn: string }>;
  skills: SkillData[];
}

interface SkillPickerProps {
  value: string;
  onChange: (skillId: string) => void;
  compact?: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  core: 'border-slate-300 bg-slate-50',
  cro: 'border-orange-300 bg-orange-50',
  content: 'border-violet-300 bg-violet-50',
  seo: 'border-green-300 bg-green-50',
  paid: 'border-red-300 bg-red-50',
  measurement: 'border-cyan-300 bg-cyan-50',
  retention: 'border-amber-300 bg-amber-50',
  growth: 'border-emerald-300 bg-emerald-50',
  strategy: 'border-blue-300 bg-blue-50',
  sales: 'border-pink-300 bg-pink-50',
};

const CATEGORY_TEXT_COLORS: Record<string, string> = {
  core: 'text-slate-600',
  cro: 'text-orange-600',
  content: 'text-violet-600',
  seo: 'text-green-600',
  paid: 'text-red-600',
  measurement: 'text-cyan-600',
  retention: 'text-amber-600',
  growth: 'text-emerald-600',
  strategy: 'text-blue-600',
  sales: 'text-pink-600',
};

let cachedData: SkillsResponse | null = null;

export function SkillPicker({ value, onChange, compact }: SkillPickerProps) {
  const { t, locale } = useLocale();
  const [data, setData] = useState<SkillsResponse | null>(cachedData);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const isRu = locale === 'ru';

  useEffect(() => {
    if (cachedData) return;
    fetch('/api/skills')
      .then((r) => r.json())
      .then((d) => {
        cachedData = d;
        setData(d);
      })
      .catch(() => {});
  }, []);

  const selectedSkill = useMemo(
    () => data?.skills.find((s) => s.id === value),
    [data, value],
  );

  const filteredSkills = useMemo(() => {
    if (!data) return [];
    if (!search.trim()) return data.skills;
    const q = search.toLowerCase();
    return data.skills.filter(
      (s) =>
        s.nameRu.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.descriptionRu.toLowerCase().includes(q) ||
        s.descriptionEn.toLowerCase().includes(q),
    );
  }, [data, search]);

  const grouped = useMemo(() => {
    const g: Record<string, SkillData[]> = {};
    for (const s of filteredSkills) {
      if (!g[s.category]) g[s.category] = [];
      g[s.category].push(s);
    }
    return g;
  }, [filteredSkills]);

  const categoryOrder = ['core', 'cro', 'content', 'seo', 'paid', 'measurement', 'retention', 'growth', 'strategy', 'sales'];

  if (!data) {
    return (
      <div className="rounded-md border border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)]">
        {t('common.loading')}
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex w-full items-center gap-2 rounded-md border px-3 text-left transition-colors hover:border-purple-300',
          compact ? 'py-1.5' : 'py-2',
          selectedSkill
            ? `${CATEGORY_COLORS[selectedSkill.category] ?? 'border-[var(--border)]'} ring-1 ring-inset ring-purple-200`
            : 'border-[var(--border)] bg-white',
        )}
      >
        <Bot className={cn('h-3.5 w-3.5', selectedSkill ? CATEGORY_TEXT_COLORS[selectedSkill.category] ?? 'text-purple-500' : 'text-[var(--muted)]')} />
        <span className={cn('flex-1 truncate text-sm', selectedSkill ? 'text-[var(--foreground)]' : 'text-[var(--muted)]')}>
          {selectedSkill ? (isRu ? selectedSkill.nameRu : selectedSkill.nameEn) : t('tasks.selectSkill')}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--muted)]" />
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-purple-200 bg-white shadow-lg">
      <div className="border-b border-[var(--border)] px-3 py-2">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('skills.search')}
            autoFocus
            className="w-full rounded-md border border-[var(--border)] bg-[var(--hover-bg)] py-1.5 pl-7 pr-2 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-purple-300 focus:outline-none"
          />
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto p-1.5">
        {categoryOrder
          .filter((cat) => cat in grouped)
          .map((cat) => {
            const skills = grouped[cat];
            const catData = data.categories[cat];
            const isExpanded = expandedCategory === cat || !!search.trim() || cat === 'core';
            const textColor = CATEGORY_TEXT_COLORS[cat] ?? 'text-slate-600';

            return (
              <div key={cat} className="mb-1">
                <button
                  type="button"
                  onClick={() => setExpandedCategory(isExpanded && cat !== 'core' && !search.trim() ? null : cat)}
                  className="flex w-full items-center gap-1.5 rounded px-2 py-1 text-[11px] font-semibold hover:bg-[var(--hover-bg)]"
                >
                  <ChevronDown className={cn('h-3 w-3 text-[var(--muted)] transition-transform', !isExpanded && '-rotate-90')} />
                  <span className={textColor}>
                    {isRu ? catData?.nameRu : catData?.nameEn}
                  </span>
                  <span className="text-[var(--muted)] font-normal">({skills.length})</span>
                </button>

                {isExpanded && (
                  <div className="mt-0.5 space-y-0.5 pl-1">
                    {skills.map((skill) => {
                      const isSelected = value === skill.id;
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => {
                            onChange(skill.id);
                            setOpen(false);
                            setSearch('');
                          }}
                          className={cn(
                            'flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors',
                            isSelected
                              ? `${CATEGORY_COLORS[cat]} ring-1 ring-inset ring-purple-200`
                              : 'hover:bg-[var(--hover-bg)]',
                          )}
                        >
                          <div className="flex-1 min-w-0">
                            <div className={cn('text-xs font-medium', isSelected ? textColor : 'text-[var(--foreground)]')}>
                              {isRu ? skill.nameRu : skill.nameEn}
                            </div>
                            <div className="mt-0.5 text-[10px] leading-relaxed text-[var(--muted)]">
                              {isRu ? skill.descriptionRu : skill.descriptionEn}
                            </div>
                          </div>
                          {isSelected && (
                            <div className="mt-0.5 h-3 w-3 flex-shrink-0 rounded-full border-2 border-purple-400 bg-purple-400">
                              <div className="flex h-full w-full items-center justify-center">
                                <div className="h-1 w-1 rounded-full bg-white" />
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
      </div>

      <div className="border-t border-[var(--border)] px-3 py-1.5">
        <button
          type="button"
          onClick={() => { setOpen(false); setSearch(''); }}
          className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
}
