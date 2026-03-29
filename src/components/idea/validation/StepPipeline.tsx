'use client';

import type {
  ValidationReviewData,
  ValidationStepData,
} from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';
import { StepCard } from '@/components/idea/validation/StepCard';

interface StepPipelineProps {
  steps: ValidationStepData[];
  reviews: ValidationReviewData[];
  selectedStepId: string | null;
  locale: string;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  onSelectStep: (stepId: string) => void;
}

export function StepPipeline({
  steps,
  reviews,
  selectedStepId,
  locale,
  t,
  onSelectStep,
}: StepPipelineProps) {
  const sortedSteps = [...steps].sort((a, b) => a.stepNumber - b.stepNumber);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-[var(--border)] px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          {t('validation.pipelineSteps')}
        </p>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto p-2">
      {sortedSteps.map((step, index) => {
        const latestReview =
          reviews
            .filter((review) => review.stepId === step.id)
            .sort((a, b) => b.attemptNumber - a.attemptNumber)[0] ?? null;
        const nextStep = sortedSteps[index + 1];
        const showConnector = !!nextStep;
        const isDone = step.status === 'accepted' || step.status === 'skipped';

        return (
          <div key={step.id}>
            <StepCard
              step={step}
              latestReview={latestReview}
              locale={locale}
              selected={selectedStepId === step.id}
              onSelect={() => onSelectStep(step.id)}
              t={t}
            />
            {showConnector && (
              <div
                className="ml-7 h-3 w-px rounded-full"
                style={{ backgroundColor: isDone ? '#10B981' : 'var(--border)' }}
              />
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
}
