'use client';

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  FlaskConical,
  Loader2,
  RefreshCw,
  Send,
  SkipForward,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  ValidationReviewData,
  ValidationStepArtifactData,
  ValidationStepData,
} from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';

export const STEP_TITLES: Record<string, { ru: string; en: string }> = {
  segment_persona: { ru: 'Сегмент и персона', en: 'Segment & Persona' },
  tam_sam_som: { ru: 'TAM / SAM / SOM', en: 'TAM / SAM / SOM' },
  competitors: { ru: 'Конкуренты', en: 'Competitors' },
  unit_economics: { ru: 'Юнит-экономика', en: 'Unit Economics' },
  demand_signals: { ru: 'Сигналы спроса', en: 'Demand Signals' },
  barriers_risks: { ru: 'Барьеры и риски', en: 'Barriers & Risks' },
};

const STATUS_STYLE: Record<
  string,
  { icon: typeof Clock; iconClass: string; badgeClass: string; dotClass: string }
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

const HUMAN_REVIEW_CHECKLISTS: Record<string, string[]> = {
  segment_persona: [
    'Минимум 2 сегмента описаны',
    'Для каждого сегмента есть размер (люди или $)',
    'Есть минимум 3 боли с источниками',
    'Перечислены каналы привлечения',
  ],
  tam_sam_som: [
    'Присутствуют TAM, SAM и SOM',
    'Есть top-down и bottom-up оценки',
    'Указан CAGR с источником',
    'Источники свежие (до 2 лет)',
  ],
  unit_economics: [
    'Заполнены CAC, LTV, LTV/CAC',
    'Есть P&L на 12 месяцев',
    'Бенчмарки подтверждены источниками',
    'Допущения описаны и реалистичны',
  ],
  barriers_risks: [
    'Проверены регуляторные, патентные, лицензионные и тех-барьеры',
    'Для каждого риска указан уровень и обоснование',
    'Есть план митигации по каждому риску',
    'Killer-риски выделены явно',
  ],
};

interface StepCardProps {
  step: ValidationStepData;
  reviews: ValidationReviewData[];
  artifact?: ValidationStepArtifactData;
  locale: string;
  expanded: boolean;
  retrying: boolean;
  feedback: string;
  onFeedbackChange: (value: string) => void;
  onToggle: () => void;
  onApprove: () => void;
  onSkip: () => void;
  onRetry: (feedback?: string) => Promise<void>;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

export function StepCard({
  step,
  reviews,
  artifact,
  locale,
  expanded,
  retrying,
  feedback,
  onFeedbackChange,
  onToggle,
  onApprove,
  onSkip,
  onRetry,
  t,
}: StepCardProps) {
  const statusStyle = STATUS_STYLE[step.status] ?? STATUS_STYLE.pending;
  const StatusIcon = statusStyle.icon;
  const stepTitle = STEP_TITLES[step.stepTag]?.[locale === 'en' ? 'en' : 'ru'] ?? step.stepTag;
  const latestReview = reviews.slice().sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
  const isActionable =
    step.status === 'awaiting_human' || step.status === 'rejected' || step.status === 'escalated';
  const alwaysExpanded =
    step.status === 'awaiting_human' || step.status === 'rejected' || step.status === 'escalated';
  const checklist = HUMAN_REVIEW_CHECKLISTS[step.stepTag] ?? [];
  const shouldSpin = step.status === 'running' || step.status === 'reviewing';

  return (
    <div
      className={cn(
        'rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 transition-all',
        expanded && 'shadow-sm',
      )}
    >
      <button
        onClick={alwaysExpanded ? undefined : onToggle}
        className={cn(
          'flex w-full items-center gap-3 text-left',
          !alwaysExpanded && 'cursor-pointer',
          alwaysExpanded && 'cursor-default',
        )}
      >
        <div
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full border',
            statusStyle.dotClass,
          )}
        >
          <StatusIcon className={cn('h-4 w-4', statusStyle.iconClass, shouldSpin && 'animate-spin')} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[var(--foreground)]">
            {step.stepNumber}. {stepTitle}
          </p>
          <p className="text-xs text-[var(--muted)]">
            {t(`validation.status.${step.status}` as MessageKey)}
            {step.retryCount > 0 && ` · ${t('validation.attempt')} ${step.retryCount + 1}`}
          </p>
        </div>
        <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', statusStyle.badgeClass)}>
          {t(`validation.status.${step.status}` as MessageKey)}
        </span>
        {!alwaysExpanded &&
          (expanded ? (
            <ChevronUp className="h-4 w-4 text-[var(--muted)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
          ))}
      </button>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-[var(--border)] pt-3">
          {latestReview && (
            <div
              className={cn(
                'rounded-md border p-3',
                latestReview.verdict === 'ACCEPT' && 'border-emerald-200 bg-emerald-50',
                latestReview.verdict === 'REVISE' && 'border-amber-200 bg-amber-50',
                latestReview.verdict === 'REJECT' && 'border-red-200 bg-red-50',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--foreground)]">
                  {t('validation.critic')} · {t('validation.attempt')} {latestReview.attemptNumber}
                </p>
                <span className="text-xs font-semibold text-[var(--foreground)]">
                  {t('validation.score')}: {(latestReview.score * 100).toFixed(0)}%
                </span>
              </div>
              {latestReview.issues.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {latestReview.issues.map((issue, index) => (
                    <li key={`${issue.field}-${index}`} className="text-xs text-[var(--foreground)]">
                      - {issue.description}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-[var(--muted)]">{t('validation.noIssues')}</p>
              )}
              {latestReview.suggestions.length > 0 && (
                <div className="mt-2 space-y-1">
                  {latestReview.suggestions.map((suggestion, index) => (
                    <p key={`${suggestion}-${index}`} className="text-xs text-emerald-700">
                      {'->'} {suggestion}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {step.status === 'awaiting_human' && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-semibold text-amber-900">{t('validation.reviewChecklistTitle')}</p>
              <ul className="mt-1 space-y-1">
                {checklist.map((item) => (
                  <li key={item} className="text-xs text-amber-800">
                    - {item}
                  </li>
                ))}
              </ul>

              <p className="mt-3 text-xs font-semibold text-amber-900">{t('validation.reviewArtifactTitle')}</p>
              {artifact ? (
                <div className="mt-1 rounded-md border border-amber-200 bg-white p-2">
                  <p className="text-xs font-medium text-[var(--foreground)]">{artifact.title}</p>
                  <p className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap text-xs text-[var(--muted)]">
                    {artifact.content}
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-xs text-amber-800">{t('validation.reviewArtifactMissing')}</p>
              )}
            </div>
          )}

          {(step.status === 'rejected' || step.status === 'escalated') && (
            <>
              <label className="block text-xs font-medium text-[var(--foreground)]">
                {t('validation.retryFeedbackLabel')}
              </label>
              <textarea
                value={feedback}
                onChange={(event) => onFeedbackChange(event.target.value)}
                placeholder={t('validation.retryFeedbackPlaceholder')}
                rows={3}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]"
              />
            </>
          )}

          {isActionable && (
            <div className="flex flex-wrap items-center gap-2">
              {step.status === 'awaiting_human' && (
                <button
                  onClick={onApprove}
                  className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {t('validation.approve')}
                </button>
              )}
              {(step.status === 'rejected' || step.status === 'escalated') && (
                <button
                  onClick={() => onRetry(feedback.trim() || undefined)}
                  disabled={retrying}
                  className="flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {retrying ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Send className="h-3 w-3" />
                  )}
                  {retrying ? t('validation.retrySending') : t('validation.retrySend')}
                </button>
              )}
              <button
                onClick={onSkip}
                className="flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
              >
                <SkipForward className="h-3 w-3" />
                {t('validation.skip')}
              </button>
              {(step.status === 'rejected' || step.status === 'escalated') && (
                <button
                  onClick={() => onRetry(undefined)}
                  disabled={retrying}
                  className="flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-60"
                >
                  <RefreshCw className="h-3 w-3" />
                  {t('validation.retry')}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
