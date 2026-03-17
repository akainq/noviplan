'use client';

import { FileText, Plus } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { formatDate } from '@/lib/utils';
import type { IdeaArtifactData } from '@/hooks/useIdeaArtifacts';
import type { MessageKey } from '@/lib/i18n/messages';

const TYPE_LABELS: Record<string, MessageKey> = {
  research: 'ideas.artifactResearch',
  document: 'ideas.artifactDocument',
  analysis: 'ideas.artifactAnalysis',
  brief: 'ideas.artifactBrief',
  other: 'ideas.artifactOther',
};

interface IdeaArtifactListProps {
  artifacts: IdeaArtifactData[];
  onAddArtifact: () => void;
}

export function IdeaArtifactList({ artifacts, onAddArtifact }: IdeaArtifactListProps) {
  const { t } = useLocale();

  return (
    <div className="border-t border-[var(--border)] pt-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          <FileText className="h-3.5 w-3.5" />
          {t('ideas.artifacts')} ({artifacts.length})
        </h3>
        <button
          onClick={onAddArtifact}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--accent)] hover:bg-[var(--hover-bg)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('ideas.newArtifact')}
        </button>
      </div>

      <div className="space-y-2">
        {artifacts.map((artifact) => (
          <div
            key={artifact.id}
            className="rounded-md border border-[var(--border)] p-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-[var(--foreground)]">{artifact.title}</span>
              <span className="rounded bg-[var(--hover-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                {t(TYPE_LABELS[artifact.artifactType ?? 'other'])}
              </span>
            </div>
            <p className="mt-1 line-clamp-3 text-xs text-[var(--muted)] whitespace-pre-wrap">
              {artifact.content}
            </p>
            <div className="mt-2 flex items-center gap-2 text-[10px] text-[var(--muted)]">
              {artifact.author && (
                <div className="flex items-center gap-1">
                  <Avatar name={artifact.author.name} avatarUrl={artifact.author.avatarUrl} size="sm" />
                  <span>{artifact.author.name}</span>
                </div>
              )}
              {artifact.createdAt && <span>{formatDate(artifact.createdAt)}</span>}
            </div>
          </div>
        ))}
      </div>

      {artifacts.length === 0 && (
        <div className="flex h-16 items-center justify-center text-xs text-[var(--muted)]">
          {t('ideas.noIdeas')}
        </div>
      )}
    </div>
  );
}
