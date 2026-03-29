'use client';

import { FileText, Plus, Bot } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { formatDate, cn } from '@/lib/utils';
import type { ProjectArtifactData } from '@/hooks/useProjectArtifacts';
import type { MessageKey } from '@/lib/i18n/messages';

const TYPE_LABELS: Record<string, MessageKey> = {
  research: 'ideas.artifactResearch',
  document: 'ideas.artifactDocument',
  analysis: 'ideas.artifactAnalysis',
  brief: 'ideas.artifactBrief',
  other: 'ideas.artifactOther',
};

const SOURCE_LABELS: Record<string, MessageKey> = {
  idea_artifact: 'projectArtifacts.sourceIdeaArtifact',
  idea_comment: 'projectArtifacts.sourceIdeaComment',
  agent_result: 'projectArtifacts.sourceAgentResult',
  manual: 'projectArtifacts.sourceManual',
  task_result: 'projectArtifacts.sourceTaskResult',
};

interface ProjectArtifactListProps {
  artifacts: ProjectArtifactData[];
  onAddArtifact: () => void;
  onArtifactClick: (artifact: ProjectArtifactData) => void;
}

export function ProjectArtifactList({ artifacts, onAddArtifact, onArtifactClick }: ProjectArtifactListProps) {
  const { t } = useLocale();

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">{t('projectArtifacts.title')}</h2>
        <button
          onClick={onAddArtifact}
          className="flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('projectArtifacts.new')}
        </button>
      </div>

      <div className="space-y-2">
        {artifacts.map((artifact) => {
          const isFromAgent = artifact.sourceType === 'agent_result' || artifact.authorType === 'agent';
          return (
            <button
              key={artifact.id}
              type="button"
              onClick={() => onArtifactClick(artifact)}
              className={cn(
                'w-full rounded-md border p-3 text-left transition-colors hover:bg-[var(--hover-bg)]',
                isFromAgent ? 'border-purple-200 bg-purple-50/30' : 'border-[var(--border)]',
              )}
            >
              <div className="flex items-center gap-2">
                {isFromAgent && <Bot className="h-3.5 w-3.5 text-purple-500" />}
                <FileText className="h-3.5 w-3.5 text-[var(--muted)]" />
                <span className="text-sm font-medium text-[var(--foreground)]">{artifact.title}</span>
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10px] font-medium',
                    isFromAgent ? 'bg-purple-100 text-purple-700' : 'bg-[var(--hover-bg)] text-[var(--muted)]',
                  )}
                >
                  {t(TYPE_LABELS[artifact.artifactType ?? 'other'])}
                </span>
                {artifact.sourceType && artifact.sourceType !== 'manual' && (
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-600">
                    {t(SOURCE_LABELS[artifact.sourceType])}
                  </span>
                )}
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
            </button>
          );
        })}
      </div>

      {artifacts.length === 0 && (
        <div className="flex h-32 items-center justify-center rounded-md border border-dashed border-[var(--border)] text-xs text-[var(--muted)]">
          {t('projectArtifacts.empty')}
        </div>
      )}
    </div>
  );
}
