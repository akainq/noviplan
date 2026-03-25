'use client';

import { useState } from 'react';
import {
  FlaskConical,
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  SkipForward,
  RefreshCw,
  ThumbsUp,
  Eye,
  ChevronDown,
  ChevronUp,
  Send,
  RotateCcw,
  History,
  FileText,
} from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import { useIdeaValidation } from '@/hooks/useIdeaValidation';
import type {
  ValidationStepData,
  ValidationReviewData,
  ValidationStepArtifactData,
} from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';

const STEP_TITLES: Record<string, { ru: string; en: string }> = {
  segment_persona: { ru: 'Сегмент и персона', en: 'Segment & Persona' },
  tam_sam_som: { ru: 'TAM / SAM / SOM', en: 'TAM / SAM / SOM' },
  competitors: { ru: 'Конкуренты', en: 'Competitors' },
  unit_economics: { ru: 'Юнит-экономика', en: 'Unit Economics' },
  demand_signals: { ru: 'Сигналы спроса', en: 'Demand Signals' },
  barriers_risks: { ru: 'Барьеры и риски', en: 'Barriers & Risks' },
};

const STATUS_CONFIG: Record<string, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  pending: { icon: Clock, color: 'text-[var(--muted)]', bg: 'bg-[var(--sidebar-bg)]' },
  running: { icon: Loader2, color: 'text-blue-600', bg: 'bg-blue-50' },
  awaiting_human: { icon: Eye, color: 'text-amber-600', bg: 'bg-amber-50' },
  reviewing: { icon: FlaskConical, color: 'text-purple-600', bg: 'bg-purple-50' },
  accepted: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  rejected: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
  escalated: { icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
  skipped: { icon: SkipForward, color: 'text-[var(--muted)]', bg: 'bg-[var(--sidebar-bg)]' },
};

interface ValidationPanelProps {
  ideaId: string;
}

export function ValidationPanel({ ideaId }: ValidationPanelProps) {
  const { t, locale } = useLocale();
  const {
    run,
    steps,
    reviews,
    stepArtifacts,
    runHistory,
    stepReports,
    loading,
    starting,
    restarting,
    startValidation,
    restartValidation,
    approveStep,
    skipStep,
    retryStep,
    makeDecision,
  } = useIdeaValidation({ ideaId });

  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [decidingAs, setDecidingAs] = useState<'go' | 'no_go' | null>(null);
  const [feedbackByStep, setFeedbackByStep] = useState<Record<string, string>>({});
  const [retryingStepId, setRetryingStepId] = useState<string | null>(null);
  const [showRestartForm, setShowRestartForm] = useState(false);
  const [restartComment, setRestartComment] = useState('');

  if (loading) {
    return (
      <div className="rounded-lg border border-[var(--border)] p-4">
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('common.loading')}
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--border)] p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <FlaskConical className="h-8 w-8 text-[var(--muted)]" />
          <div>
            <p className="text-sm font-medium text-[var(--foreground)]">
              {t('validation.noRun')}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {t('validation.noRunDesc')}
            </p>
          </div>
          <button
            onClick={startValidation}
            disabled={starting}
            className="mt-2 flex items-center gap-2 rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {starting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('validation.starting')}
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                {t('validation.start')}
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  const sortedSteps = [...steps].sort((a, b) => a.stepNumber - b.stepNumber);
  const runStatusKey = `validation.status.${run.status}` as MessageKey;
  const isCompleted = run.status === 'completed';
  const isPaused = run.status === 'paused';
  const hasDecision = run.goNoGoDecision !== null && run.goNoGoDecision !== undefined;

  const completedCount = steps.filter(
    (s) => s.status === 'accepted' || s.status === 'skipped',
  ).length;
  const progress = steps.length > 0 ? (completedCount / steps.length) * 100 : 0;
  const pausedSteps = sortedSteps.filter(
    (s) => s.status === 'rejected' || s.status === 'escalated',
  );
  const latestReviewByStep = new Map<string, ValidationReviewData>();
  for (const step of pausedSteps) {
    const latest = reviews
      .filter((r) => r.stepId === step.id)
      .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
    if (latest) {
      latestReviewByStep.set(step.id, latest);
    }
  }

  return (
    <div className="rounded-lg border border-[var(--border)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {t('validation.title')}
          </h3>
        </div>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-xs font-medium',
            run.status === 'running' && 'bg-blue-100 text-blue-700',
            run.status === 'completed' && 'bg-emerald-100 text-emerald-700',
            run.status === 'paused' && 'bg-amber-100 text-amber-700',
            run.status === 'failed' && 'bg-red-100 text-red-700',
            run.status === 'pending' && 'bg-gray-100 text-gray-700',
          )}
        >
          {t(runStatusKey)}
        </span>
      </div>

      <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--muted)]">
          {t('validation.runIdLabel')}: <span className="font-mono">{run.id.slice(0, 8)}</span>
        </p>
        <button
          onClick={() => setShowRestartForm((prev) => !prev)}
          disabled={restarting}
          className="flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-60"
        >
          {restarting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RotateCcw className="h-3.5 w-3.5" />
          )}
          {t('validation.restartButton')}
        </button>
      </div>

      {showRestartForm && (
        <div className="mx-4 mt-3 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
          <p className="text-xs font-semibold text-[var(--foreground)]">
            {t('validation.restartConfirmTitle')}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {t('validation.restartConfirmDesc')}
          </p>
          <label className="mt-3 block text-xs font-medium text-[var(--foreground)]">
            {t('validation.restartCommentLabel')}
          </label>
          <textarea
            value={restartComment}
            onChange={(e) => setRestartComment(e.target.value)}
            placeholder={t('validation.restartCommentPlaceholder')}
            rows={3}
            className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]"
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={async () => {
                await restartValidation(restartComment.trim() || undefined);
                setShowRestartForm(false);
                setRestartComment('');
              }}
              disabled={restarting}
              className="flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {restarting ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {t('validation.restartStarting')}
                </>
              ) : (
                <>
                  <RotateCcw className="h-3 w-3" />
                  {t('validation.restartConfirmAction')}
                </>
              )}
            </button>
            <button
              onClick={() => setShowRestartForm(false)}
              disabled={restarting}
              className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-60"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      <div className="mx-4 mt-3">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sidebar-bg)]">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-1 text-xs text-[var(--muted)]">
          {completedCount} / {steps.length}
        </p>
      </div>

      <div className="mx-4 mt-4 rounded-md border border-[var(--border)] p-3">
        <div className="mb-2 flex items-center gap-2">
          <FileText className="h-4 w-4 text-[var(--accent)]" />
          <p className="text-sm font-semibold text-[var(--foreground)]">
            {t('validation.stepReportsTitle')}
          </p>
        </div>
        <div className="space-y-2">
          {stepReports
            .slice()
            .sort((a, b) => a.step.stepNumber - b.step.stepNumber)
            .map((report) => {
              const reportStepTitle =
                STEP_TITLES[report.step.stepTag]?.[locale === 'en' ? 'en' : 'ru'] ??
                report.step.stepTag;
              return (
                <div
                  key={report.step.id}
                  className="rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--foreground)]">
                      {report.step.stepNumber}. {reportStepTitle}
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">
                      {t(`validation.status.${report.step.status}` as MessageKey)}
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    {t('validation.attempt')}: {report.step.retryCount + 1} ·{' '}
                    {t('validation.updatedAtLabel')}:{' '}
                    {new Date(report.step.updatedAt).toLocaleString(locale)}
                  </p>
                  {report.latestReview && (
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      {t('validation.score')}: {(report.latestReview.score * 100).toFixed(0)}% ·{' '}
                      {t(`validation.verdict.${report.latestReview.verdict}` as MessageKey)}
                    </p>
                  )}
                  {report.latestReview?.issues?.length ? (
                    <ul className="mt-1 space-y-0.5">
                      {report.latestReview.issues.slice(0, 2).map((issue, idx) => (
                        <li key={idx} className="text-[11px] text-[var(--muted)]">
                          - {issue.description}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      {t('validation.noIssues')}
                    </p>
                  )}
                  {report.artifact && (
                    <div className="mt-2 rounded-md border border-[var(--border)] bg-[var(--bg)] p-2">
                      <p className="text-[11px] font-medium text-[var(--foreground)]">
                        {report.artifact.title}
                      </p>
                      <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-[11px] text-[var(--muted)]">
                        {report.artifact.content}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>

      <div className="mx-4 mt-3 rounded-md border border-[var(--border)] p-3">
        <div className="mb-2 flex items-center gap-2">
          <History className="h-4 w-4 text-[var(--accent)]" />
          <p className="text-sm font-semibold text-[var(--foreground)]">
            {t('validation.runHistoryTitle')}
          </p>
        </div>
        <div className="space-y-1.5">
          {runHistory.map((historyItem) => (
            <div
              key={historyItem.id}
              className={cn(
                'flex items-center justify-between rounded-md border px-2 py-1.5 text-xs',
                historyItem.id === run.id
                  ? 'border-[var(--accent)] bg-[var(--sidebar-bg)]'
                  : 'border-[var(--border)]',
              )}
            >
              <span className="font-mono text-[11px] text-[var(--muted)]">
                {historyItem.id.slice(0, 8)}
              </span>
              <span>{t(`validation.status.${historyItem.status}` as MessageKey)}</span>
              <span className="text-[11px] text-[var(--muted)]">
                {new Date(historyItem.createdAt).toLocaleString(locale)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {isPaused && (
        <div className="mx-4 mt-3 rounded-md border border-amber-200 bg-amber-50 p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-700" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-900">
                {t('validation.pausedActionTitle')}
              </p>
              <p className="mt-1 text-xs text-amber-800">
                {t('validation.pausedActionDesc')}
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-3">
            {pausedSteps.map((step) => {
              const stepTitle =
                STEP_TITLES[step.stepTag]?.[locale === 'en' ? 'en' : 'ru'] ?? step.stepTag;
              const latestReview = latestReviewByStep.get(step.id);
              const feedback = feedbackByStep[step.id] ?? '';
              const isSubmitting = retryingStepId === step.id;

              return (
                <div
                  key={step.id}
                  className="rounded-md border border-amber-200 bg-white p-3"
                >
                  <p className="text-xs font-semibold text-[var(--foreground)]">
                    {t('validation.stepNeedsAction')}: {step.stepNumber}. {stepTitle}
                  </p>
                  {latestReview && (
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {t('validation.critic')} · {t('validation.score')}:{' '}
                      {(latestReview.score * 100).toFixed(0)}% ·{' '}
                      {t(`validation.verdict.${latestReview.verdict}` as MessageKey)}
                    </p>
                  )}

                  <div className="mt-2">
                    <p className="mb-1 text-xs font-medium text-[var(--foreground)]">
                      {t('validation.latestIssues')}
                    </p>
                    {latestReview?.issues?.length ? (
                      <ul className="space-y-1">
                        {latestReview.issues.map((issue, idx) => (
                          <li key={idx} className="text-xs text-[var(--muted)]">
                            - {issue.description}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-[var(--muted)]">{t('validation.noIssues')}</p>
                    )}
                  </div>

                  <label className="mt-3 block text-xs font-medium text-[var(--foreground)]">
                    {t('validation.retryFeedbackLabel')}
                  </label>
                  <textarea
                    value={feedback}
                    onChange={(e) =>
                      setFeedbackByStep((prev) => ({ ...prev, [step.id]: e.target.value }))
                    }
                    placeholder={t('validation.retryFeedbackPlaceholder')}
                    rows={3}
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]"
                  />

                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={async () => {
                        setRetryingStepId(step.id);
                        await retryStep(step.id, feedbackByStep[step.id]?.trim() || undefined);
                        setRetryingStepId(null);
                      }}
                      disabled={isSubmitting}
                      className="flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          {t('validation.retrySending')}
                        </>
                      ) : (
                        <>
                          <Send className="h-3 w-3" />
                          {t('validation.retrySend')}
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => skipStep(step.id)}
                      className="flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
                    >
                      <SkipForward className="h-3 w-3" />
                      {t('validation.skip')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="divide-y divide-[var(--border)] p-4 pt-3">
        {sortedSteps.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            reviews={reviews.filter((r) => r.stepId === step.id)}
            artifact={stepArtifacts.find((a) => a.id === step.artifactId)}
            locale={locale}
            t={t}
            expanded={
              expandedStep === step.id ||
              step.status === 'awaiting_human' ||
              step.status === 'rejected' ||
              step.status === 'escalated'
            }
            onToggle={() =>
              setExpandedStep((prev) => (prev === step.id ? null : step.id))
            }
            onApprove={() => approveStep(step.id)}
            onSkip={() => skipStep(step.id)}
            onRetry={() => retryStep(step.id)}
          />
        ))}
      </div>

      {isCompleted && !hasDecision && (
        <div className="border-t border-[var(--border)] p-4">
          <h4 className="mb-3 text-sm font-semibold text-[var(--foreground)]">
            {t('validation.goNoGo')}
          </h4>
          <textarea
            value={decisionNote}
            onChange={(e) => setDecisionNote(e.target.value)}
            placeholder={t('validation.decisionNotePlaceholder')}
            className="mb-3 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]"
            rows={2}
          />
          <div className="flex gap-2">
            <button
              onClick={async () => {
                setDecidingAs('go');
                await makeDecision('go', decisionNote || undefined);
                setDecidingAs(null);
              }}
              disabled={decidingAs !== null}
              className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {decidingAs === 'go' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ThumbsUp className="h-3.5 w-3.5" />
              )}
              {t('validation.go')}
            </button>
            <button
              onClick={async () => {
                setDecidingAs('no_go');
                await makeDecision('no_go', decisionNote || undefined);
                setDecidingAs(null);
              }}
              disabled={decidingAs !== null}
              className="flex items-center gap-1.5 rounded-md border border-[var(--border)] px-4 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50"
            >
              {decidingAs === 'no_go' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <XCircle className="h-3.5 w-3.5" />
              )}
              {t('validation.noGo')}
            </button>
          </div>
        </div>
      )}

      {hasDecision && (
        <div
          className={cn(
            'border-t border-[var(--border)] p-4',
            run.goNoGoDecision === 'go' ? 'bg-emerald-50' : 'bg-red-50',
          )}
        >
          <p className="text-sm font-medium">
            {run.goNoGoDecision === 'go'
              ? t('validation.go')
              : t('validation.noGo')}
          </p>
          {run.decisionNote && (
            <p className="mt-1 text-xs text-[var(--muted)]">{run.decisionNote}</p>
          )}
        </div>
      )}
    </div>
  );
}

interface StepRowProps {
  step: ValidationStepData;
  reviews: ValidationReviewData[];
  artifact?: ValidationStepArtifactData;
  locale: string;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  expanded: boolean;
  onToggle: () => void;
  onApprove: () => void;
  onSkip: () => void;
  onRetry: () => void;
}

function StepRow({
  step,
  reviews,
  artifact,
  locale,
  t,
  expanded,
  onToggle,
  onApprove,
  onSkip,
  onRetry,
}: StepRowProps) {
  const config = STATUS_CONFIG[step.status] ?? STATUS_CONFIG.pending;
  const Icon = config.icon;
  const stepTitle =
    STEP_TITLES[step.stepTag]?.[locale === 'en' ? 'en' : 'ru'] ?? step.stepTag;
  const statusKey = `validation.status.${step.status}` as MessageKey;
  const isAnimated = step.status === 'running' || step.status === 'reviewing';
  const hasActions =
    step.status === 'awaiting_human' ||
    step.status === 'rejected' ||
    step.status === 'escalated';
  const isAlwaysExpanded =
    step.status === 'awaiting_human' ||
    step.status === 'rejected' ||
    step.status === 'escalated';
  const hasReviews = reviews.length > 0;
  const latestReview = reviews
    .slice()
    .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
  const rejectionReasons = (latestReview?.issues ?? [])
    .map((issue) => issue.description)
    .filter(Boolean);
  const isAwaitingHuman = step.status === 'awaiting_human';
  const checklist = HUMAN_REVIEW_CHECKLISTS[step.stepTag] ?? [];

  return (
    <div className="py-2.5 first:pt-0 last:pb-0">
      <button
        onClick={isAlwaysExpanded ? undefined : onToggle}
        className={cn(
          'flex w-full items-center gap-3 text-left',
          isAlwaysExpanded && 'cursor-default',
        )}
      >
        <div className={cn('flex h-7 w-7 items-center justify-center rounded-full', config.bg)}>
          <Icon
            className={cn('h-3.5 w-3.5', config.color, isAnimated && 'animate-spin')}
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-[var(--foreground)] truncate">
            {step.stepNumber}. {stepTitle}
          </p>
          <p className="text-xs text-[var(--muted)]">
            {t(statusKey)}
            {step.retryCount > 0 && ` · ${t('validation.attempt')} ${step.retryCount + 1}`}
          </p>
        </div>
        {(hasActions || hasReviews) && !isAlwaysExpanded && (
          expanded ? (
            <ChevronUp className="h-4 w-4 text-[var(--muted)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--muted)]" />
          )
        )}
      </button>

      {expanded && (
        <div className="ml-10 mt-2 space-y-2">
          {(step.status === 'rejected' || step.status === 'escalated') && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3">
              <p className="text-xs font-semibold text-red-800">
                {t('validation.rejectionReasonTitle' as MessageKey)}
              </p>
              {rejectionReasons.length > 0 ? (
                <ul className="mt-1 space-y-1">
                  {rejectionReasons.map((reason, index) => (
                    <li key={index} className="text-xs text-red-700">
                      - {reason}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-red-700">
                  {t('validation.rejectionReasonFallback' as MessageKey)}
                </p>
              )}
            </div>
          )}

          {hasActions && (
            <div className="flex gap-2">
              {isAwaitingHuman && (
                <button
                  onClick={onApprove}
                  className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {t('validation.approve')}
                </button>
              )}
              {(step.status === 'rejected' || step.status === 'escalated') && (
                <>
                  <button
                    onClick={onRetry}
                    className="flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {t('validation.retry')}
                  </button>
                  <button
                    onClick={onSkip}
                    className="flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
                  >
                    <SkipForward className="h-3 w-3" />
                    {t('validation.skip')}
                  </button>
                </>
              )}
            </div>
          )}

          {isAwaitingHuman && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-semibold text-amber-900">
                {t('validation.reviewChecklistTitle')}
              </p>
              <ul className="mt-1 space-y-1">
                {checklist.map((item) => (
                  <li key={item} className="text-xs text-amber-800">
                    - {item}
                  </li>
                ))}
              </ul>

              <p className="mt-3 text-xs font-semibold text-amber-900">
                {t('validation.reviewArtifactTitle')}
              </p>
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

          {hasReviews &&
            reviews
              .sort((a, b) => a.attemptNumber - b.attemptNumber)
              .map((review) => (
                <ReviewCard key={review.id} review={review} t={t} />
              ))}
        </div>
      )}
    </div>
  );
}

interface ReviewCardProps {
  review: ValidationReviewData;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

function ReviewCard({ review, t }: ReviewCardProps) {
  const verdictKey = `validation.verdict.${review.verdict}` as MessageKey;

  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--muted)]">
          {t('validation.critic')} · {t('validation.attempt')} {review.attemptNumber}
        </span>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-medium',
              review.verdict === 'ACCEPT' && 'bg-emerald-100 text-emerald-700',
              review.verdict === 'REVISE' && 'bg-amber-100 text-amber-700',
              review.verdict === 'REJECT' && 'bg-red-100 text-red-700',
            )}
          >
            {t(verdictKey)}
          </span>
          <span className="text-xs text-[var(--muted)]">
            {t('validation.score')}: {(review.score * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {review.issues.length > 0 && (
        <ul className="mt-2 space-y-1">
          {review.issues.map((issue, i) => (
            <li key={i} className="flex items-start gap-1.5 text-xs">
              <span
                className={cn(
                  'mt-0.5 inline-block h-1.5 w-1.5 rounded-full flex-shrink-0',
                  issue.severity === 'critical' && 'bg-red-500',
                  issue.severity === 'major' && 'bg-amber-500',
                  issue.severity === 'minor' && 'bg-gray-400',
                )}
              />
              <span className="text-[var(--muted)]">{issue.description}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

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
