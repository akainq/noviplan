'use client';

import { useEffect, useState } from 'react';
import { X, Bot, Trash2 } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { ProjectArtifactData } from '@/hooks/useProjectArtifacts';
import type { MessageKey } from '@/lib/i18n/messages';

interface ProjectArtifactModalProps {
  artifact: ProjectArtifactData | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (artifactId: string, data: Record<string, unknown>) => Promise<unknown>;
  onDelete: (artifactId: string) => Promise<void>;
}

const TYPE_LABELS: Record<string, MessageKey> = {
  research: 'ideas.artifactResearch',
  document: 'ideas.artifactDocument',
  analysis: 'ideas.artifactAnalysis',
  brief: 'ideas.artifactBrief',
  other: 'ideas.artifactOther',
};

const TYPE_OPTIONS = ['research', 'document', 'analysis', 'brief', 'other'] as const;

export function ProjectArtifactModal({ artifact, open, onClose, onUpdate, onDelete }: ProjectArtifactModalProps) {
  const { t } = useLocale();
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    if (!artifact) return;
    setEditTitle(artifact.title);
    setEditContent(artifact.content);
  }, [artifact]);

  if (!open || !artifact) return null;
  const artifactId = artifact.id;

  async function save(update: Record<string, unknown>) {
    await onUpdate(artifactId, update);
  }

  async function handleDelete() {
    if (!confirm(t('projectArtifacts.deleteConfirm'))) return;
    await onDelete(artifactId);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 pt-12">
      <div className="relative w-full max-w-3xl rounded-lg border border-[var(--border)] bg-white shadow-xl">
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1">
          <button
            onClick={handleDelete}
            className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[#C4554D]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={() => {
              const title = editTitle.trim();
              if (title && title !== artifact.title) void save({ title });
            }}
            className="w-full border-none pr-16 text-2xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
            placeholder={t('projectArtifacts.new')}
          />

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1 text-xs text-[var(--muted)]">{t('ideas.artifactType')}</div>
              <select
                value={artifact.artifactType ?? 'other'}
                onChange={(e) => void save({ artifactType: e.target.value })}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              >
                {TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {t(TYPE_LABELS[type])}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              {(artifact.sourceType === 'agent_result' || artifact.authorType === 'agent') && (
                <span className="flex items-center gap-1 rounded bg-purple-100 px-2 py-1 text-xs font-medium text-purple-700">
                  <Bot className="h-3.5 w-3.5" />
                  {t('ideas.agentProducedBy')}
                </span>
              )}
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-2 text-sm font-medium text-[var(--foreground)]">{t('ideas.artifactContent')}</div>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              onBlur={() => {
                const content = editContent.trim();
                if (content && content !== artifact.content) {
                  void save({ content });
                }
              }}
              rows={16}
              className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              placeholder={t('ideas.description')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
