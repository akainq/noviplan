'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Bot,
  Search,
  MousePointerClick,
  UserPlus,
  Rocket,
  FileInput,
  MessageSquarePlus,
  LockKeyhole,
  PenTool,
  Pencil,
  Mail,
  Mails,
  Share2,
  LayoutGrid,
  Magnet,
  SearchIcon,
  Sparkles,
  Database,
  Network,
  GitCompare,
  Code,
  Megaphone,
  Image,
  BarChart2,
  FlaskConical,
  Shield,
  Wrench,
  Users,
  Lightbulb,
  Brain,
  DollarSign,
  GitMerge,
  Presentation,
  FileText,
  ListChecks,
  BarChart3,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { MessageKey } from '@/lib/i18n/messages';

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

const ICON_MAP: Record<string, LucideIcon> = {
  'mouse-pointer-click': MousePointerClick,
  'user-plus': UserPlus,
  rocket: Rocket,
  'file-input': FileInput,
  'message-square-plus': MessageSquarePlus,
  'lock-keyhole': LockKeyhole,
  'pen-tool': PenTool,
  pencil: Pencil,
  mail: Mail,
  mails: Mails,
  'share-2': Share2,
  'layout-grid': LayoutGrid,
  magnet: Magnet,
  search: SearchIcon,
  sparkles: Sparkles,
  database: Database,
  network: Network,
  'git-compare': GitCompare,
  code: Code,
  megaphone: Megaphone,
  image: Image,
  'bar-chart-2': BarChart2,
  'flask-conical': FlaskConical,
  shield: Shield,
  wrench: Wrench,
  users: Users,
  lightbulb: Lightbulb,
  brain: Brain,
  'dollar-sign': DollarSign,
  'git-merge': GitMerge,
  presentation: Presentation,
  'file-text': FileText,
  'list-checks': ListChecks,
  'bar-chart-3': BarChart3,
};

const CATEGORY_COLORS: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  core: { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700', badge: 'bg-slate-100 text-slate-600' },
  cro: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', badge: 'bg-orange-100 text-orange-600' },
  content: { bg: 'bg-violet-50', border: 'border-violet-200', text: 'text-violet-700', badge: 'bg-violet-100 text-violet-600' },
  seo: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', badge: 'bg-green-100 text-green-600' },
  paid: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', badge: 'bg-red-100 text-red-600' },
  measurement: { bg: 'bg-cyan-50', border: 'border-cyan-200', text: 'text-cyan-700', badge: 'bg-cyan-100 text-cyan-600' },
  retention: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-600' },
  growth: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-600' },
  strategy: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-600' },
  sales: { bg: 'bg-pink-50', border: 'border-pink-200', text: 'text-pink-700', badge: 'bg-pink-100 text-pink-600' },
};

export default function SkillLibraryPage() {
  const { t, locale } = useLocale();
  const [data, setData] = useState<SkillsResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/skills')
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  const isRu = locale === 'ru';

  const filteredSkills = useMemo(() => {
    if (!data) return [];
    let skills = data.skills;

    if (selectedCategory) {
      skills = skills.filter((s) => s.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      skills = skills.filter(
        (s) =>
          s.nameRu.toLowerCase().includes(q) ||
          s.nameEn.toLowerCase().includes(q) ||
          s.descriptionRu.toLowerCase().includes(q) ||
          s.descriptionEn.toLowerCase().includes(q),
      );
    }

    return skills;
  }, [data, selectedCategory, searchQuery]);

  const groupedSkills = useMemo(() => {
    const groups: Record<string, SkillData[]> = {};
    for (const skill of filteredSkills) {
      if (!groups[skill.category]) groups[skill.category] = [];
      groups[skill.category].push(skill);
    }
    return groups;
  }, [filteredSkills]);

  const categoryKeys = useMemo(() => {
    if (!data) return [];
    const order = ['core', 'cro', 'content', 'seo', 'paid', 'measurement', 'retention', 'growth', 'strategy', 'sales'];
    return order.filter((k) => k in data.categories);
  }, [data]);

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-sm text-[var(--muted)]">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <Bot className="h-5 w-5 text-purple-600" />
          <h1 className="text-xl font-semibold text-[var(--foreground)]">{t('skills.library')}</h1>
        </div>
        <p className="text-sm text-[var(--muted)]">{t('skills.libraryDesc')}</p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('skills.search')}
            className="w-full rounded-lg border border-[var(--border)] bg-white py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-purple-300 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setSelectedCategory(null)}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
              !selectedCategory
                ? 'bg-purple-600 text-white'
                : 'bg-[var(--hover-bg)] text-[var(--muted)] hover:text-[var(--foreground)]',
            )}
          >
            {t('skills.allCategories')}
          </button>
          {categoryKeys.map((key) => {
            const cat = data.categories[key];
            const colors = CATEGORY_COLORS[key] ?? CATEGORY_COLORS.core;
            const isActive = selectedCategory === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedCategory(isActive ? null : key)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  isActive
                    ? `${colors.badge} ring-1 ring-inset ring-current`
                    : 'bg-[var(--hover-bg)] text-[var(--muted)] hover:text-[var(--foreground)]',
                )}
              >
                {isRu ? cat.nameRu : cat.nameEn}
              </button>
            );
          })}
        </div>
      </div>

      {filteredSkills.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-[var(--border)]">
          <p className="text-sm text-[var(--muted)]">{t('skills.noResults')}</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedSkills).map(([category, skills]) => {
            const cat = data.categories[category];
            const colors = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.core;
            const catKey = `skills.category.${category}` as MessageKey;
            return (
              <div key={category}>
                <h2 className={cn('mb-3 text-sm font-semibold', colors.text)}>
                  {t(catKey)}
                  <span className="ml-2 text-xs font-normal text-[var(--muted)]">
                    {skills.length}
                  </span>
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {skills.map((skill) => {
                    const Icon = ICON_MAP[skill.icon] ?? Bot;
                    const isExpanded = expandedSkill === skill.id;
                    return (
                      <button
                        key={skill.id}
                        onClick={() => setExpandedSkill(isExpanded ? null : skill.id)}
                        className={cn(
                          'group relative flex flex-col rounded-lg border p-4 text-left transition-all hover:shadow-sm',
                          colors.border,
                          isExpanded ? colors.bg : 'bg-white',
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className={cn('rounded-lg p-2', colors.bg)}>
                            <Icon className={cn('h-4 w-4', colors.text)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-[var(--foreground)]">
                              {isRu ? skill.nameRu : skill.nameEn}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                              {isRu ? skill.descriptionRu : skill.descriptionEn}
                            </p>
                          </div>
                        </div>
                        {isExpanded && (
                          <div className="mt-3 border-t border-[var(--border)] pt-3">
                            <div className="flex items-center gap-2">
                              <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', colors.badge)}>
                                {isRu ? cat?.nameRu : cat?.nameEn}
                              </span>
                              <code className="rounded bg-[var(--hover-bg)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
                                {skill.id}
                              </code>
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
