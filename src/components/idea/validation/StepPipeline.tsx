'use client';

import type {
  ValidationReviewData,
  ValidationStepArtifactData,
  ValidationStepData,
} from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';
import { StepCard } from '@/components/idea/validation/StepCard';

interface StepPipelineProps {
  steps: ValidationStepData[];
  reviews: ValidationReviewData[];
  stepArtifacts: ValidationStepArtifactData[];
  expandedStep: string | null;
  retryingStepId: string | null;
  feedbackByStep: Record<string, string>;
  locale: string;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  onToggleStep: (stepId: string) => void;
  onFeedbackChange: (stepId: string, value: string) => void;
  onApprove: (stepId: string) => void;
  onSkip: (stepId: string) => void;
  onRetry: (stepId: string, feedback?: string) => Promise<void>;
}

export function StepPipeline({
  steps,
  reviews,
  stepArtifacts,
  expandedStep,
  retryingStepId,
  feedbackByStep,
  locale,
  t,
  onToggleStep,
  onFeedbackChange,
  onApprove,
  onSkip,
  onRetry,
}: StepPipelineProps) {
  const sortedSteps = [...steps].sort((a, b) => a.stepNumber - b.stepNumber);

  return (
    <div className="space-y-0 p-4 pt-3">
      {sortedSteps.map((step, index) => {
        const isDone = step.status === 'accepted' || step.status === 'skipped';
        const isAutoExpanded =
          step.status === 'awaiting_human' ||
          step.status === 'rejected' ||
          step.status === 'escalated';
        const expanded = isAutoExpanded || expandedStep === step.id;
        const nextStep = sortedSteps[index + 1];
        const showConnector = !!nextStep;

        return (
          <div key={step.id}>
            <StepCard
              step={step}
              reviews={reviews.filter((review) => review.stepId === step.id)}
              artifact={stepArtifacts.find((artifact) => artifact.id === step.artifactId)}
              locale={locale}
              expanded={expanded}
              retrying={retryingStepId === step.id}
              feedback={feedbackByStep[step.id] ?? ''}
              onFeedbackChange={(value) => onFeedbackChange(step.id, value)}
              onToggle={() => onToggleStep(step.id)}
              onApprove={() => onApprove(step.id)}
              onSkip={() => onSkip(step.id)}
              onRetry={(feedback) => onRetry(step.id, feedback)}
              t={t}
            />
            {showConnector && (
              <div className="ml-4 h-4 w-[2px] rounded-full" style={{ backgroundColor: isDone ? '#10B981' : 'var(--border)' }} />
            )}
          </div>
        );
      })}
    </div>
  );
}
