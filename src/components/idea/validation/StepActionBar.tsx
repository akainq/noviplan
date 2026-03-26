'use client';

import { CheckCircle2, Loader2, RefreshCw, Send, SkipForward } from 'lucide-react';
import type { ValidationStepData } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';

interface StepActionBarProps {
  step: ValidationStepData;
  retrying: boolean;
  hasFeedback: boolean;
  canRegenerate: boolean;
  onApprove: () => void;
  onSkip: () => void;
  onRetry: (withFeedback: boolean) => void;
  onRegenerate: () => void;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

export function StepActionBar({
  step,
  retrying,
  hasFeedback,
  canRegenerate,
  onApprove,
  onSkip,
  onRetry,
  onRegenerate,
  t,
}: StepActionBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] px-5 py-3">
      <p className="mr-auto text-xs text-[var(--muted)]">
        {t('validation.attempt')} {step.retryCount + 1} / {step.maxRetries + 1}
      </p>

      <button
        onClick={onSkip}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
      >
        <SkipForward className="h-3 w-3" />
        {t('validation.skip')}
      </button>

      {step.status === 'awaiting_human' && (
        <button
          onClick={onApprove}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-3 w-3" />
          {t('validation.approve')}
        </button>
      )}

      {(step.status === 'rejected' || step.status === 'escalated') && (
        <>
          <button
            onClick={() => onRetry(false)}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-60"
          >
            <RefreshCw className="h-3 w-3" />
            {t('validation.retry')}
          </button>
          <button
            onClick={() => onRetry(hasFeedback)}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            {retrying ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
            {retrying ? t('validation.retrySending') : t('validation.retrySend')}
          </button>
        </>
      )}

      {canRegenerate && (
        <button
          onClick={onRegenerate}
          disabled={retrying}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-60"
        >
          {retrying ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
          {retrying ? t('validation.regenerating') : t('validation.regenerate')}
        </button>
      )}
    </div>
  );
}
