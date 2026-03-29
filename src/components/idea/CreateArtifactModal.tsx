'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';

interface CreateArtifactModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; content: string; artifactType?: string }) => void;
}

export function CreateArtifactModal({ open, onClose, onSubmit }: CreateArtifactModalProps) {
  const { t } = useLocale();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [artifactType, setArtifactType] = useState('other');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setLoading(true);
    try {
      await onSubmit({
        title: title.trim(),
        content: content.trim(),
        artifactType,
      });
      setTitle('');
      setContent('');
      setArtifactType('other');
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">{t('ideas.newArtifact')}</h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('ideas.artifacts')}
            autoFocus
            className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <select
            value={artifactType}
            onChange={(e) => setArtifactType(e.target.value)}
            className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="research">{t('ideas.artifactResearch')}</option>
            <option value="document">{t('ideas.artifactDocument')}</option>
            <option value="analysis">{t('ideas.artifactAnalysis')}</option>
            <option value="brief">{t('ideas.artifactBrief')}</option>
            <option value="other">{t('ideas.artifactOther')}</option>
          </select>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t('ideas.description')}
            rows={6}
            className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />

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
