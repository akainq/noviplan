'use client';

import { Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ValidationReviewData } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';

interface IssueCardProps {
  issue: ValidationReviewData['issues'][number];
  suggestion?: string;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

export function IssueCard({ issue, suggestion, t }: IssueCardProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
      <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
        <span
          className={cn(
            'rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
            issue.severity === 'critical' && 'bg-red-100 text-red-700',
            issue.severity === 'major' && 'bg-amber-100 text-amber-700',
            issue.severity === 'minor' && 'bg-[var(--sidebar-bg)] text-[var(--muted)]',
          )}
        >
          {t(`validation.issue.${issue.severity}` as MessageKey)}
        </span>
        <p className="min-w-0 flex-1 truncate text-xs font-semibold text-[var(--foreground)]">{issue.field}</p>
        <code className="rounded bg-[var(--sidebar-bg)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
          {issue.location}
        </code>
      </div>
      <div className="px-3 py-2">
        <p className="text-sm text-[var(--foreground)]">{issue.description}</p>
      </div>
      {suggestion && (
        <div className="flex items-start gap-2 border-t border-emerald-200 bg-emerald-50 px-3 py-2">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              {t('validation.issue.suggestion')}
            </p>
            <p className="mt-0.5 text-xs text-emerald-700">{suggestion}</p>
          </div>
        </div>
      )}
    </div>
  );
}
