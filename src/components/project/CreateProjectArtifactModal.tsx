'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { MessageKey } from '@/lib/i18n/messages';

interface CreateProjectArtifactModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; content: string; artifactType?: string }) => Promise<unknown>;
}

const TYPE_LABELS: Record<string, MessageKey> = {
  research: 'ideas.artifactResearch',
  document: 'ideas.artifactDocument',
  analysis: 'ideas.artifactAnalysis',
  brief: 'ideas.artifactBrief',
  other: 'ideas.artifactOther',
};

const TYPE_OPTIONS = ['research', 'document', 'analysis', 'brief', 'other'] as const;

export function CreateProjectArtifactModal({ open, onClose, onSubmit }: CreateProjectArtifactModalProps) {
  const { t } = useLocale();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [artifactType, setArtifactType] = useState('document');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setLoading(true);
    try {
      await onSubmit({ title: title.trim(), content: content.trim(), artifactType });
      setTitle('');
      setContent('');
      setArtifactType('document');
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">{t('projectArtifacts.new')}</h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--muted)]">{t('ideas.artifactType')}</label>
            <select
              value={artifactType}
              onChange={(e) => setArtifactType(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
            >
              {TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {t(TYPE_LABELS[type])}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('projectArtifacts.new')}
              className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t('ideas.artifactContent')}
              rows={8}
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
              disabled={!title.trim() || !content.trim() || loading}
              className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              {loading ? t('common.createLoading') : t('common.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
