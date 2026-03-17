'use client';

import { useCallback, useEffect, useState } from 'react';
import { X, MessageSquare, Bot } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { formatRelativeDate } from '@/lib/utils';
import type { IdeaArtifactData } from '@/hooks/useIdeaArtifacts';
import type { MessageKey } from '@/lib/i18n/messages';

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string | null };
}

interface IdeaArtifactModalProps {
  ideaId: string;
  artifact: IdeaArtifactData | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (artifactId: string, data: Record<string, unknown>) => Promise<unknown>;
}

const TYPE_LABELS: Record<string, MessageKey> = {
  research: 'ideas.artifactResearch',
  document: 'ideas.artifactDocument',
  analysis: 'ideas.artifactAnalysis',
  brief: 'ideas.artifactBrief',
  other: 'ideas.artifactOther',
};

const TYPE_OPTIONS = ['research', 'document', 'analysis', 'brief', 'other'] as const;

export function IdeaArtifactModal({ ideaId, artifact, open, onClose, onUpdate }: IdeaArtifactModalProps) {
  const { t } = useLocale();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    if (!artifact) return;
    setEditTitle(artifact.title);
    setEditContent(artifact.content);
  }, [artifact]);

  const fetchComments = useCallback(async () => {
    if (!artifact) return;
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments?ideaArtifactId=${artifact.id}`);
      if (res.ok) setComments(await res.json());
    } catch {}
  }, [ideaId, artifact]);

  useEffect(() => {
    if (!open || !artifact) return;
    void fetchComments();
  }, [open, artifact, fetchComments]);

  if (!open || !artifact) return null;
  const artifactId = artifact.id;

  async function save(update: Record<string, unknown>) {
    await onUpdate(artifactId, update);
  }

  async function handleAddComment() {
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newComment.trim(),
          ideaArtifactId: artifactId,
        }),
      });
      if (res.ok) {
        setNewComment('');
        void fetchComments();
      }
    } catch {}
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 pt-12">
      <div className="relative w-full max-w-3xl rounded-lg border border-[var(--border)] bg-white shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-md p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6">
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={() => {
              const title = editTitle.trim();
              if (title && title !== artifact.title) void save({ title });
            }}
            className="w-full border-none pr-8 text-2xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
            placeholder={t('ideas.newArtifact')}
          />

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1 text-xs text-[var(--muted)]">{t('ideas.artifacts')}</div>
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
            <div className="flex items-end">
              {artifact.authorType === 'agent' && (
                <span className="flex items-center gap-1 rounded bg-purple-100 px-2 py-1 text-xs font-medium text-purple-700">
                  <Bot className="h-3.5 w-3.5" />
                  {t('ideas.agentProducedBy')}
                </span>
              )}
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-2 text-sm font-medium text-[var(--foreground)]">{t('ideas.description')}</div>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              onBlur={() => {
                const content = editContent.trim();
                if (content && content !== artifact.content) {
                  void save({ content });
                }
              }}
              rows={12}
              className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              placeholder={t('ideas.description')}
            />
          </div>

          <div className="mt-6 border-t border-[var(--border)] pt-5">
            <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              <MessageSquare className="h-3.5 w-3.5" />
              {t('ideas.comments')} ({comments.length})
            </h3>

            <div className="space-y-3">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-2">
                  <Avatar name={comment.author.name} avatarUrl={comment.author.avatarUrl} size="sm" />
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-medium text-[var(--foreground)]">{comment.author.name}</span>
                      <span className="text-xs text-[var(--muted)]">{formatRelativeDate(comment.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm text-[var(--foreground)]">{comment.content}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex gap-2">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={t('ideas.comments') + '...'}
                rows={2}
                className="flex-1 rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                onClick={handleAddComment}
                disabled={!newComment.trim()}
                className="self-end rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                {t('ideas.send')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
