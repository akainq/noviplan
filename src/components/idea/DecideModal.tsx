'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';

interface DecideModalProps {
  open: boolean;
  decision: 'promote' | 'reject' | 'pause';
  ideaTitle: string;
  onClose: () => void;
  onSubmit: (data: { decision: string; decisionNote?: string; projectName?: string; projectPrefix?: string }) => void;
}

export function DecideModal({ open, decision, ideaTitle, onClose, onSubmit }: DecideModalProps) {
  const { t } = useLocale();
  const [decisionNote, setDecisionNote] = useState('');
  const [projectName, setProjectName] = useState(ideaTitle);
  const [projectPrefix, setProjectPrefix] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const needsNote = decision === 'reject' || decision === 'pause';
  const isPromote = decision === 'promote';

  const titleMap = {
    promote: t('ideas.promote'),
    reject: t('ideas.reject'),
    pause: t('ideas.pause'),
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (needsNote && !decisionNote.trim()) return;
    setLoading(true);
    try {
      await onSubmit({
        decision,
        decisionNote: decisionNote.trim() || undefined,
        projectName: isPromote ? projectName.trim() || undefined : undefined,
        projectPrefix: isPromote && projectPrefix.trim() ? projectPrefix.trim() : undefined,
      });
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">{titleMap[decision]}</h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {isPromote && (
            <>
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">{t('ideas.projectName')}</label>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">{t('ideas.projectPrefix')}</label>
                <input
                  value={projectPrefix}
                  onChange={(e) => setProjectPrefix(e.target.value.toUpperCase())}
                  placeholder="PRJ"
                  className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs text-[var(--muted)]">
              {t('ideas.decisionNote')}
              {needsNote && <span className="text-red-500"> *</span>}
            </label>
            <textarea
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder={t('ideas.decisionNotePlaceholder')}
              rows={3}
              className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={(needsNote && !decisionNote.trim()) || loading}
              className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              {loading ? t('common.createLoading') : isPromote ? t('ideas.promoteConfirm') : t('ideas.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
