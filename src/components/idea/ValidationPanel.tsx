'use client';

import { useMemo, useState } from 'react';
import { FlaskConical, Loader2, Play, ThumbsUp, XCircle } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import { useIdeaValidation } from '@/hooks/useIdeaValidation';
import { ValidationHeader } from '@/components/idea/validation/ValidationHeader';
import { StepPipeline } from '@/components/idea/validation/StepPipeline';
import { StepDetailPanel } from '@/components/idea/validation/StepDetailPanel';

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
    stepReports,
    loading,
    starting,
    restarting,
    startValidation,
    restartValidation,
    approveStep,
    skipStep,
    retryStep,
    regenerateStep,
    makeDecision,
  } = useIdeaValidation({ ideaId });

  const [manualSelectedStepId, setManualSelectedStepId] = useState<string | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [decidingAs, setDecidingAs] = useState<'go' | 'no_go' | null>(null);
  const [feedbackByStep, setFeedbackByStep] = useState<Record<string, string>>({});
  const [retryBlocksByStep, setRetryBlocksByStep] = useState<
    Record<string, Array<{ criterion: string; fact: string; source: string }>>
  >({});
  const [retryingStepId, setRetryingStepId] = useState<string | null>(null);

  const sortedSteps = useMemo(() => [...steps].sort((a, b) => a.stepNumber - b.stepNumber), [steps]);
  const autoSelectedStepId =
    sortedSteps.find(
      (step) => step.status === 'awaiting_human' || step.status === 'rejected' || step.status === 'escalated',
    )?.id ?? sortedSteps[0]?.id ?? null;
  const selectedStepId =
    manualSelectedStepId && sortedSteps.some((step) => step.id === manualSelectedStepId)
      ? manualSelectedStepId
      : autoSelectedStepId;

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
  const selectedStep =
    sortedSteps.find((step) => step.id === selectedStepId) ?? sortedSteps[0] ?? null;
  const selectedReviews = reviews.filter((review) => review.stepId === selectedStep?.id);
  const selectedReport = selectedStep ? stepReports.find((report) => report.step.id === selectedStep.id) : null;
  const selectedArtifact = selectedReport?.artifact
    ? selectedReport.artifact
    : selectedStep
      ? stepArtifacts.find((artifact) => artifact.id === selectedStep.artifactId) ?? null
      : null;

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)]">
      <ValidationHeader
        run={run}
        steps={steps}
        restarting={restarting}
        t={t}
        onRestart={restartValidation}
      />

      <div className="flex h-[calc(100vh-24rem)] min-h-[560px]">
        <div className="w-[320px] border-r border-[var(--border)] bg-[var(--bg)]">
          <StepPipeline
            steps={steps}
            reviews={reviews}
            selectedStepId={selectedStepId}
            locale={locale}
            t={t}
            onSelectStep={setManualSelectedStepId}
          />
        </div>
        <div className="min-w-0 flex-1 bg-[var(--bg)]">
          {selectedStep ? (
            <StepDetailPanel
              step={selectedStep}
              reviews={selectedReviews}
              artifact={selectedArtifact}
              locale={locale}
              feedback={feedbackByStep[selectedStep.id] ?? ''}
              retryBlocks={retryBlocksByStep[selectedStep.id] ?? []}
              retrying={retryingStepId === selectedStep.id}
              t={t}
              onFeedbackChange={(value) =>
                setFeedbackByStep((prev) => ({ ...prev, [selectedStep.id]: value }))
              }
              onRetryBlocksChange={(blocks) =>
                setRetryBlocksByStep((prev) => ({ ...prev, [selectedStep.id]: blocks }))
              }
              onApprove={() => approveStep(selectedStep.id)}
              onSkip={() => skipStep(selectedStep.id)}
              onRetry={async (params) => {
                setRetryingStepId(selectedStep.id);
                await retryStep(selectedStep.id, params.userFeedback, params.retryBlocks);
                setRetryingStepId(null);
              }}
              onRegenerate={async (feedback?: string) => {
                setRetryingStepId(selectedStep.id);
                await regenerateStep(selectedStep.id, feedback);
                setRetryingStepId(null);
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
              {t('validation.noRunDesc')}
            </div>
          )}
        </div>
      </div>

      {isCompleted && !hasDecision && (
        <div className="border-t border-[var(--border)] bg-[var(--bg)] p-4">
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
            'border-t border-[var(--border)] p-4 text-[var(--foreground)]',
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
