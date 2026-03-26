'use client';

import { AlertTriangle, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ValidationReviewData } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';

interface VerdictBannerProps {
  review: ValidationReviewData | null;
  fallbackStatus?: string;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

export function VerdictBanner({ review, fallbackStatus, t }: VerdictBannerProps) {
  const tone =
    review?.verdict === 'ACCEPT'
      ? 'accept'
      : review?.verdict === 'REJECT' || fallbackStatus === 'rejected' || fallbackStatus === 'escalated'
        ? 'reject'
        : 'revise';

  const icon =
    tone === 'accept' ? (
      <CheckCircle2 className="h-5 w-5" />
    ) : tone === 'reject' ? (
      <XCircle className="h-5 w-5" />
    ) : (
      <RefreshCw className="h-5 w-5" />
    );

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border px-4 py-3',
        tone === 'accept' && 'border-emerald-200 bg-emerald-50',
        tone === 'revise' && 'border-amber-200 bg-amber-50',
        tone === 'reject' && 'border-red-200 bg-red-50',
      )}
    >
      <div
        className={cn(
          'rounded-lg p-2',
          tone === 'accept' && 'bg-emerald-100 text-emerald-700',
          tone === 'revise' && 'bg-amber-100 text-amber-700',
          tone === 'reject' && 'bg-red-100 text-red-700',
        )}
      >
        {tone === 'reject' && fallbackStatus === 'escalated' ? <AlertTriangle className="h-5 w-5" /> : icon}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm font-semibold',
            tone === 'accept' && 'text-emerald-800',
            tone === 'revise' && 'text-amber-800',
            tone === 'reject' && 'text-red-800',
          )}
        >
          {review ? t(`validation.verdict.${review.verdict}` as MessageKey) : t('validation.stepNeedsAction')}
        </p>
        <p
          className={cn(
            'mt-1 text-xs',
            tone === 'accept' && 'text-emerald-700',
            tone === 'revise' && 'text-amber-700',
            tone === 'reject' && 'text-red-700',
          )}
        >
          {review?.issues.length
            ? review.issues[0]?.description
            : t(
                fallbackStatus === 'escalated'
                  ? 'validation.detail.escalatedDesc'
                  : fallbackStatus === 'accepted'
                    ? 'validation.detail.acceptedDesc'
                    : 'validation.detail.reviseDesc',
              )}
        </p>
      </div>
      {review && (
        <div className="shrink-0 text-right">
          <p
            className={cn(
              'font-mono text-lg font-bold leading-none',
              tone === 'accept' && 'text-emerald-800',
              tone === 'revise' && 'text-amber-800',
              tone === 'reject' && 'text-red-800',
            )}
          >
            {(review.score * 100).toFixed(0)}%
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-[var(--muted)]">{t('validation.score')}</p>
        </div>
      )}
    </div>
  );
}
