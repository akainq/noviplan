'use client';

import { Check, X } from 'lucide-react';
import type { ValidationReviewData } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';
import { getStepDefinitionByTag } from '@/lib/validation/step-definitions';
import type { StepTag } from '@/lib/validation/step-definitions';

interface CriticChecklistProps {
  stepTag: string;
  review: ValidationReviewData | null;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

export function CriticChecklist({ stepTag, review, t }: CriticChecklistProps) {
  const definition = getStepDefinitionByTag(stepTag as StepTag);
  const checklist = definition?.checklist ?? [];

  if (!checklist.length) {
    return null;
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
        {t('validation.detail.checklistTitle')}
      </p>
      <div className="space-y-1 rounded-xl border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
        {checklist.map((item) => {
          const passed = review ? Boolean(review.checklistResult[item.id]) : false;
          return (
            <div key={item.id} className="flex items-start gap-2 py-1">
              <span
                className={
                  passed
                    ? 'mt-0.5 rounded-md border border-emerald-300 bg-emerald-100 p-0.5 text-emerald-700'
                    : 'mt-0.5 rounded-md border border-red-300 bg-red-100 p-0.5 text-red-700'
                }
              >
                {passed ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
              </span>
              <span className={passed ? 'text-xs text-[var(--muted)]' : 'text-xs font-medium text-[var(--foreground)]'}>
                {item.description}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
