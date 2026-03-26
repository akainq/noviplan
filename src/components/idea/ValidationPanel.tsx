'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, FlaskConical, History, Loader2, Play, ThumbsUp, XCircle } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import { useIdeaValidation } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';
import { ValidationHeader } from '@/components/idea/validation/ValidationHeader';
import { StepPipeline } from '@/components/idea/validation/StepPipeline';
import { STEP_TITLES } from '@/components/idea/validation/StepCard';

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
  const [showDetails, setShowDetails] = useState(false);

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
            <p className="text-sm font-medium text-[var(--foreground)]">{t('validation.noRun')}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">{t('validation.noRunDesc')}</p>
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

  const isCompleted = run.status === 'completed';
  const hasDecision = run.goNoGoDecision !== null && run.goNoGoDecision !== undefined;

  return (
    <div className="rounded-lg border border-[var(--border)]">
      <ValidationHeader
        run={run}
        steps={steps}
        restarting={restarting}
        t={t}
        onRestart={restartValidation}
      />

      <StepPipeline
        steps={steps}
        reviews={reviews}
        stepArtifacts={stepArtifacts}
        expandedStep={expandedStep}
        retryingStepId={retryingStepId}
        feedbackByStep={feedbackByStep}
        locale={locale}
        t={t}
        onToggleStep={(stepId) => setExpandedStep((prev) => (prev === stepId ? null : stepId))}
        onFeedbackChange={(stepId, value) =>
          setFeedbackByStep((prev) => ({ ...prev, [stepId]: value }))
        }
        onApprove={approveStep}
        onSkip={skipStep}
        onRetry={async (stepId, feedback) => {
          setRetryingStepId(stepId);
          await retryStep(stepId, feedback);
          setRetryingStepId(null);
        }}
      />

      <div className="border-t border-[var(--border)] p-4">
        <button
          onClick={() => setShowDetails((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-md border border-[var(--border)] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] hover:bg-[var(--hover-bg)]"
        >
          <span>{t('validation.moreDetails')}</span>
          {showDetails ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {showDetails && (
          <div className="mt-3 space-y-3">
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
                        {t('validation.updatedAtLabel')}: {new Date(report.step.updatedAt).toLocaleString(locale)}
                      </p>
                      {report.latestReview && (
                        <p className="mt-1 text-[11px] text-[var(--muted)]">
                          {t('validation.score')}: {(report.latestReview.score * 100).toFixed(0)}% ·{' '}
                          {t(`validation.verdict.${report.latestReview.verdict}` as MessageKey)}
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>

            <div className="rounded-md border border-[var(--border)] p-3">
              <div className="mb-2 flex items-center gap-2">
                <History className="h-4 w-4 text-[var(--accent)]" />
                <p className="text-sm font-semibold text-[var(--foreground)]">{t('validation.runHistoryTitle')}</p>
              </div>
              <div className="space-y-1.5">
                {runHistory.map((historyItem) => (
                  <div
                    key={historyItem.id}
                    className={cn(
                      'flex items-center justify-between rounded-md border px-2 py-1.5 text-xs',
                      historyItem.id === run.id ? 'border-[var(--accent)] bg-[var(--sidebar-bg)]' : 'border-[var(--border)]',
                    )}
                  >
                    <span className="font-mono text-[11px] text-[var(--muted)]">{historyItem.id.slice(0, 8)}</span>
                    <span>{t(`validation.status.${historyItem.status}` as MessageKey)}</span>
                    <span className="text-[11px] text-[var(--muted)]">
                      {new Date(historyItem.createdAt).toLocaleString(locale)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {isCompleted && !hasDecision && (
        <div className="border-t border-[var(--border)] p-4">
          <h4 className="mb-3 text-sm font-semibold text-[var(--foreground)]">{t('validation.goNoGo')}</h4>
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
              {decidingAs === 'go' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ThumbsUp className="h-3.5 w-3.5" />}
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
              {decidingAs === 'no_go' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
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
            {run.goNoGoDecision === 'go' ? t('validation.go') : t('validation.noGo')}
          </p>
          {run.decisionNote && <p className="mt-1 text-xs text-[var(--muted)]">{run.decisionNote}</p>}
        </div>
      )}
    </div>
  );
}
