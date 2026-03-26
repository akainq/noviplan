'use client';

import { useState } from 'react';
import { AlertTriangle, FileText, PauseCircle, Sparkles, Wrench } from 'lucide-react';
import type {
  ValidationReviewData,
  ValidationStepArtifactData,
  ValidationStepData,
} from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';
import { STEP_TITLES } from '@/components/idea/validation/StepCard';
import { VerdictBanner } from '@/components/idea/validation/VerdictBanner';
import { CriticChecklist } from '@/components/idea/validation/CriticChecklist';
import { IssueCard } from '@/components/idea/validation/IssueCard';
import { ContextInput } from '@/components/idea/validation/ContextInput';
import { StepActionBar } from '@/components/idea/validation/StepActionBar';

interface StepDetailPanelProps {
  step: ValidationStepData;
  reviews: ValidationReviewData[];
  artifact: ValidationStepArtifactData | null;
  locale: string;
  feedback: string;
  retryBlocks: Array<{ criterion: string; fact: string; source: string }>;
  retrying: boolean;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  onFeedbackChange: (value: string) => void;
  onRetryBlocksChange: (blocks: Array<{ criterion: string; fact: string; source: string }>) => void;
  onApprove: () => void;
  onSkip: () => void;
  onRetry: (params: {
    userFeedback?: string;
    retryBlocks?: Array<{ criterion: string; fact: string; source: string }>;
  }) => Promise<void>;
  onRegenerate: (feedback?: string) => Promise<void>;
}

export function StepDetailPanel({
  step,
  reviews,
  artifact,
  locale,
  feedback,
  retryBlocks,
  retrying,
  t,
  onFeedbackChange,
  onRetryBlocksChange,
  onApprove,
  onSkip,
  onRetry,
  onRegenerate,
}: StepDetailPanelProps) {
  const [artifactExpanded, setArtifactExpanded] = useState(false);
  const stepTitle = STEP_TITLES[step.stepTag]?.[locale === 'en' ? 'en' : 'ru'] ?? step.stepTag;
  const latestReview = reviews.slice().sort((a, b) => b.attemptNumber - a.attemptNumber)[0] ?? null;
  const isWaiting = step.status === 'pending';
  const isRunning = step.status === 'running' || step.status === 'reviewing';
  const isActionable =
    step.status === 'awaiting_human' || step.status === 'rejected' || step.status === 'escalated';
  const canRegenerate =
    step.status === 'awaiting_human' ||
    step.status === 'accepted' ||
    step.status === 'rejected' ||
    step.status === 'escalated' ||
    step.status === 'skipped';
  const canAddRetryContext = step.status === 'rejected' || step.status === 'escalated';
  const hasStructuredBlocks = retryBlocks.some(
    (block) => block.criterion.trim() && block.fact.trim() && block.source.trim(),
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="mb-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            {t('validation.detail.stepLabel')} #{step.stepNumber}
          </p>
          <h3 className="mt-1 text-xl font-semibold text-[var(--foreground)]">{stepTitle}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[var(--sidebar-bg)] px-2 py-1 text-[11px] text-[var(--muted)]">
              {step.stepType === 'human_agent' ? t('validation.detail.stepTypeHuman') : t('validation.detail.stepTypeAgent')}
            </span>
            <span className="rounded-md bg-[var(--sidebar-bg)] px-2 py-1 text-[11px] text-[var(--muted)]">
              {t('validation.attempt')} {step.retryCount + 1} / {step.maxRetries + 1}
            </span>
          </div>
        </div>

        {latestReview || step.status === 'rejected' || step.status === 'escalated' || step.status === 'accepted' ? (
          <div className="mb-5">
            <VerdictBanner review={latestReview} fallbackStatus={step.status} t={t} />
          </div>
        ) : null}

        {(step.failureReason === 'technical_error' || step.failureReason === 'quality_reject') && (
          <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
            <div className="flex items-start gap-2">
              {step.failureReason === 'technical_error' ? (
                <Wrench className="mt-0.5 h-4 w-4 text-red-700" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-700" />
              )}
              <div>
                <p className="text-xs font-semibold text-[var(--foreground)]">
                  {step.failureReason === 'technical_error'
                    ? t('validation.reason.technicalErrorTitle')
                    : t('validation.reason.qualityRejectTitle')}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {step.failureReason === 'technical_error'
                    ? t('validation.reason.technicalErrorHint')
                    : t('validation.reason.qualityRejectHint')}
                </p>
                {step.failureMessage && (
                  <p className="mt-2 rounded-md bg-[var(--bg)] p-2 text-xs text-[var(--foreground)]">
                    {step.failureMessage}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {isWaiting && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar-bg)] px-4 py-5 text-center">
            <PauseCircle className="mx-auto h-8 w-8 text-[var(--muted)]" />
            <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">{t('validation.detail.waitingTitle')}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">{t('validation.detail.waitingDesc')}</p>
            {step.dependsOn.length > 0 && (
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {step.dependsOn.map((dep) => (
                  <span key={dep} className="rounded-md bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--muted)]">
                    {t('validation.detail.dependsOn')} #{dep}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {isRunning && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-5 text-center">
            <Sparkles className="mx-auto h-7 w-7 animate-pulse text-blue-600" />
            <p className="mt-2 text-sm font-semibold text-blue-800">{t('validation.detail.runningTitle')}</p>
            <p className="mt-1 text-xs text-blue-700">{t('validation.detail.runningDesc')}</p>
          </div>
        )}

        {latestReview && (
          <>
            <div className="mb-5">
              <CriticChecklist stepTag={step.stepTag} review={latestReview} t={t} />
            </div>

            {latestReview.issues.length > 0 && (
              <div className="mb-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {t('validation.detail.issuesTitle')}
                </p>
                <div className="space-y-2">
                  {latestReview.issues.map((issue, index) => (
                    <IssueCard
                      key={`${issue.field}-${index}`}
                      issue={issue}
                      suggestion={latestReview.suggestions[index]}
                      t={t}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mb-5">
          <div className={canAddRetryContext ? 'grid gap-4 2xl:grid-cols-[1.15fr_1fr]' : ''}>
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {t('validation.detail.artifactTitle')}
                </p>
                {artifact && (
                  <button
                    type="button"
                    onClick={() => setArtifactExpanded((prev) => !prev)}
                    className="rounded-md border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
                  >
                    {artifactExpanded ? t('validation.detail.artifactCollapse') : t('validation.detail.artifactExpand')}
                  </button>
                )}
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
                {artifact ? (
                  <div className="flex h-full min-h-0 flex-col gap-2">
                    <div className="flex items-start gap-2">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--foreground)]">{artifact.title}</p>
                        <p className="mt-0.5 text-[11px] text-[var(--muted)]">{t('validation.detail.artifactHint')}</p>
                      </div>
                    </div>
                    <div
                      className={
                        artifactExpanded
                          ? 'min-h-[34rem] overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3'
                          : 'h-80 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3'
                      }
                    >
                      <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--foreground)]">
                        {artifact.content}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--muted)]">{t('validation.reviewArtifactMissing')}</p>
                )}
              </div>
            </div>

            {canAddRetryContext && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {t('validation.context.commentTitle')}
                </p>
                <ContextInput
                  stepTag={step.stepTag}
                  review={latestReview}
                  value={feedback}
                  retryBlocks={retryBlocks}
                  onChange={onFeedbackChange}
                  onRetryBlocksChange={onRetryBlocksChange}
                  t={t}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {(isActionable || canRegenerate) && (
        <StepActionBar
          step={step}
          retrying={retrying}
          hasFeedback={Boolean(feedback.trim()) || hasStructuredBlocks}
          canRegenerate={canRegenerate}
          onApprove={onApprove}
          onSkip={onSkip}
          onRetry={(withFeedback) =>
            onRetry({
              userFeedback: withFeedback ? feedback.trim() || undefined : undefined,
              retryBlocks: hasStructuredBlocks ? retryBlocks : undefined,
            })
          }
          onRegenerate={() => onRegenerate(feedback.trim() || undefined)}
          t={t}
        />
      )}
    </div>
  );
}
