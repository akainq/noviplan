'use client';

import { useState } from 'react';
import { FlaskConical, Loader2, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ValidationRunData, ValidationStepData } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';

interface ValidationHeaderProps {
  run: ValidationRunData;
  steps: ValidationStepData[];
  restarting: boolean;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  onRestart: (comment?: string) => Promise<void>;
}

export function ValidationHeader({ run, steps, restarting, t, onRestart }: ValidationHeaderProps) {
  const [showRestartForm, setShowRestartForm] = useState(false);
  const [restartComment, setRestartComment] = useState('');

  const counts = {
    accepted: steps.filter((step) => step.status === 'accepted' || step.status === 'skipped').length,
    revise: steps.filter((step) => step.status === 'needs_human_decision' || step.status === 'awaiting_human').length,
    rejected: steps.filter((step) => step.status === 'rejected' || step.status === 'escalated').length,
    waiting: steps.filter((step) => step.status === 'pending' || step.status === 'running' || step.status === 'reviewing')
      .length,
  };

  return (
    <div className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <FlaskConical className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <h3 className="truncate text-sm font-semibold text-[var(--foreground)]">{t('validation.title')}</h3>
          <span className="font-mono text-[11px] text-[var(--muted)]">#{run.id.slice(0, 8)}</span>
        </div>
        <span
          className={cn(
            'rounded-md px-2 py-1 text-[11px] font-medium',
            run.status === 'running' && 'bg-blue-100 text-blue-700',
            run.status === 'completed' && 'bg-emerald-100 text-emerald-700',
            run.status === 'paused' && 'bg-amber-100 text-amber-700',
            run.status === 'failed' && 'bg-red-100 text-red-700',
            run.status === 'pending' && 'bg-gray-100 text-gray-700',
          )}
        >
          {t(`validation.status.${run.status}` as MessageKey)}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <span className="rounded-md bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-700">
            {counts.accepted} {t('validation.summary.accepted')}
          </span>
          <span className="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-700">
            {counts.revise} {t('validation.summary.revise')}
          </span>
          <span className="rounded-md bg-red-100 px-2 py-1 text-[11px] font-semibold text-red-700">
            {counts.rejected} {t('validation.summary.rejected')}
          </span>
          <span className="rounded-md bg-[var(--sidebar-bg)] px-2 py-1 text-[11px] font-semibold text-[var(--muted)]">
            {counts.waiting} {t('validation.summary.waiting')}
          </span>
        </div>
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
        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
          <p className="text-xs font-semibold text-[var(--foreground)]">
            {t('validation.restartConfirmTitle')}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">{t('validation.restartConfirmDesc')}</p>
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
                await onRestart(restartComment.trim() || undefined);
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
    </div>
  );
}
