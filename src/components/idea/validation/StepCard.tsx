'use client';

import { AlertTriangle, CheckCircle2, Clock, Eye, FlaskConical, Loader2, SkipForward, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ValidationReviewData, ValidationStepData } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';

export const STEP_TITLES: Record<string, { ru: string; en: string }> = {
  segment_persona: { ru: 'Сегмент и персона', en: 'Segment & Persona' },
  tam_sam_som: { ru: 'TAM / SAM / SOM', en: 'TAM / SAM / SOM' },
  competitors: { ru: 'Конкуренты', en: 'Competitors' },
  unit_economics: { ru: 'Юнит-экономика', en: 'Unit Economics' },
  demand_signals: { ru: 'Сигналы спроса', en: 'Demand Signals' },
  barriers_risks: { ru: 'Барьеры и риски', en: 'Barriers & Risks' },
};

export const STATUS_STYLE: Record<
  string,
  {
    icon: typeof Clock;
    iconClass: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  pending: {
    icon: Clock,
    iconClass: 'text-[var(--muted)]',
    badgeClass: 'bg-[var(--sidebar-bg)] text-[var(--muted)]',
    dotClass: 'border-[var(--border)] bg-[var(--bg)]',
  },
  running: {
    icon: Loader2,
    iconClass: 'text-blue-600',
    badgeClass: 'bg-blue-100 text-blue-700',
    dotClass: 'border-blue-300 bg-blue-50',
  },
  awaiting_human: {
    icon: Eye,
    iconClass: 'text-amber-600',
    badgeClass: 'bg-amber-100 text-amber-700',
    dotClass: 'border-amber-300 bg-amber-50',
  },
  needs_human_decision: {
    icon: Eye,
    iconClass: 'text-amber-600',
    badgeClass: 'bg-amber-100 text-amber-700',
    dotClass: 'border-amber-300 bg-amber-50',
  },
  reviewing: {
    icon: FlaskConical,
    iconClass: 'text-purple-600',
    badgeClass: 'bg-purple-100 text-purple-700',
    dotClass: 'border-purple-300 bg-purple-50',
  },
  accepted: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-700',
    dotClass: 'border-emerald-300 bg-emerald-50',
  },
  rejected: {
    icon: XCircle,
    iconClass: 'text-red-600',
    badgeClass: 'bg-red-100 text-red-700',
    dotClass: 'border-red-300 bg-red-50',
  },
  escalated: {
    icon: AlertTriangle,
    iconClass: 'text-orange-600',
    badgeClass: 'bg-orange-100 text-orange-700',
    dotClass: 'border-orange-300 bg-orange-50',
  },
  skipped: {
    icon: SkipForward,
    iconClass: 'text-[var(--muted)]',
    badgeClass: 'bg-[var(--sidebar-bg)] text-[var(--muted)]',
    dotClass: 'border-[var(--border)] bg-[var(--bg)]',
  },
};

interface StepListItemProps {
  step: ValidationStepData;
  latestReview: ValidationReviewData | null;
  locale: string;
  selected: boolean;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  onSelect: () => void;
}

export function StepCard({ step, latestReview, locale, selected, t, onSelect }: StepListItemProps) {
  const statusStyle = STATUS_STYLE[step.status] ?? STATUS_STYLE.pending;
  const StatusIcon = statusStyle.icon;
  const stepTitle = STEP_TITLES[step.stepTag]?.[locale === 'en' ? 'en' : 'ru'] ?? step.stepTag;
  const shouldSpin = step.status === 'running' || step.status === 'reviewing';
  const needsAction = step.status === 'needs_human_decision';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'relative flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors',
        selected
          ? 'border-[var(--accent)] bg-[var(--hover-bg)]'
          : 'border-transparent hover:border-[var(--border)] hover:bg-[var(--sidebar-bg)]',
      )}
    >
      <div className={cn('flex h-8 w-8 items-center justify-center rounded-full border', statusStyle.dotClass)}>
        <StatusIcon className={cn('h-4 w-4', statusStyle.iconClass, shouldSpin && 'animate-spin')} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--foreground)]">
          {step.stepNumber}. {stepTitle}
        </p>
        <p className="truncate text-xs text-[var(--muted)]">
          {latestReview
            ? `${t('validation.score')}: ${(latestReview.score * 100).toFixed(0)}% · ${t(
                `validation.verdict.${latestReview.verdict}` as MessageKey,
              )}`
            : t(`validation.status.${step.status}` as MessageKey)}
        </p>
      </div>
      <span className={cn('rounded-md px-2 py-1 text-[10px] font-semibold uppercase', statusStyle.badgeClass)}>
        {t(`validation.status.${step.status}` as MessageKey)}
      </span>
      {needsAction && (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden />
      )}
    </button>
  );
}
