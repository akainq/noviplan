'use client';

import { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import type { ValidationReviewData } from '@/hooks/useIdeaValidation';
import type { MessageKey } from '@/lib/i18n/messages';
import { getStepDefinitionByTag } from '@/lib/validation/step-definitions';
import type { StepTag } from '@/lib/validation/step-definitions';

interface ContextInputProps {
  stepTag: string;
  review: ValidationReviewData | null;
  value: string;
  retryBlocks: Array<{ criterion: string; fact: string; source: string }>;
  onChange: (value: string) => void;
  onRetryBlocksChange: (blocks: Array<{ criterion: string; fact: string; source: string }>) => void;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

export function ContextInput({
  stepTag,
  review,
  value,
  retryBlocks,
  onChange,
  onRetryBlocksChange,
  t,
}: ContextInputProps) {
  const definition = getStepDefinitionByTag(stepTag as StepTag);
  const prompts = useMemo(() => {
    if (!definition || !review) {
      return [];
    }
    return definition.checklist
      .filter((item) => !review.checklistResult[item.id])
      .slice(0, 3)
      .map((item) => item.description);
  }, [definition, review]);

  const addPrompt = (prompt: string) => {
    if (value.includes(prompt)) {
      return;
    }
    onChange(value ? `${value}\n\n${prompt}` : prompt);
  };

  const addRetryBlock = () => {
    onRetryBlocksChange([...retryBlocks, { criterion: '', fact: '', source: '' }]);
  };

  const updateRetryBlock = (
    index: number,
    patch: Partial<{ criterion: string; fact: string; source: string }>,
  ) => {
    onRetryBlocksChange(retryBlocks.map((block, i) => (i === index ? { ...block, ...patch } : block)));
  };

  const removeRetryBlock = (index: number) => {
    onRetryBlocksChange(retryBlocks.filter((_, i) => i !== index));
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--sidebar-bg)] p-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{t('validation.context.title')}</p>
      <p className="mt-1 text-xs text-[var(--muted)]">{t('validation.context.subtitle')}</p>

      {prompts.length > 0 && (
        <div className="mt-3 space-y-2">
          {prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => addPrompt(prompt)}
              className="flex w-full items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-left hover:border-[var(--accent)] hover:bg-[var(--hover-bg)]"
            >
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="text-xs text-[var(--foreground)]">{prompt}</span>
            </button>
          ))}
        </div>
      )}

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('validation.context.placeholder')}
        rows={10}
        className="mt-3 min-h-56 w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm leading-6 text-[var(--foreground)] placeholder:text-[var(--muted)]"
      />

      <div className="mt-3 space-y-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t('validation.context.blocksTitle')}
          </p>
          <button
            type="button"
            onClick={addRetryBlock}
            className="rounded-md border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
          >
            {t('validation.context.addBlock')}
          </button>
        </div>

        {retryBlocks.length === 0 && (
          <p className="text-xs text-[var(--muted)]">{t('validation.context.blocksEmpty')}</p>
        )}

        {retryBlocks.map((block, index) => (
          <div key={index} className="space-y-1 rounded-md border border-[var(--border)] p-2">
            <input
              value={block.criterion}
              onChange={(event) => updateRetryBlock(index, { criterion: event.target.value })}
              placeholder={t('validation.context.blockCriterion')}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-2 py-1 text-xs text-[var(--foreground)]"
            />
            <textarea
              value={block.fact}
              onChange={(event) => updateRetryBlock(index, { fact: event.target.value })}
              placeholder={t('validation.context.blockFact')}
              rows={2}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-2 py-1 text-xs text-[var(--foreground)]"
            />
            <input
              value={block.source}
              onChange={(event) => updateRetryBlock(index, { source: event.target.value })}
              placeholder={t('validation.context.blockSource')}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-2 py-1 text-xs text-[var(--foreground)]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => removeRetryBlock(index)}
                className="rounded-md px-2 py-1 text-[11px] text-red-700 hover:bg-red-50"
              >
                {t('validation.context.removeBlock')}
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-2 text-[11px] text-[var(--muted)]">
        {t('validation.context.hint')}{' '}
        {review?.focusOnly?.length ? (
          <code className="rounded bg-[var(--bg)] px-1.5 py-0.5">{review.focusOnly.join(', ')}</code>
        ) : (
          <span>{t('validation.context.allFields')}</span>
        )}
      </p>
    </div>
  );
}
