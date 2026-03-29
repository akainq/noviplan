'use client';

import { useCallback, useEffect, useState } from 'react';
import { X, MessageSquare, Bot, Loader2 } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn, formatRelativeDate } from '@/lib/utils';
import type { IdeaArtifactData } from '@/hooks/useIdeaArtifacts';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';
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
  tasks?: IdeaTaskData[];
  onRevisionRequested?: () => void;
}

const TYPE_LABELS: Record<string, MessageKey> = {
  research: 'ideas.artifactResearch',
  document: 'ideas.artifactDocument',
  analysis: 'ideas.artifactAnalysis',
  brief: 'ideas.artifactBrief',
  other: 'ideas.artifactOther',
};

const TYPE_OPTIONS = ['research', 'document', 'analysis', 'brief', 'other'] as const;

export function IdeaArtifactModal({ ideaId, artifact, open, onClose, onUpdate, tasks, onRevisionRequested }: IdeaArtifactModalProps) {
  const { t } = useLocale();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [sendingRevision, setSendingRevision] = useState(false);
  const [revisionMessage, setRevisionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const revisionTask = tasks?.find(
    (task) =>
      task.targetArtifactId === artifact?.id &&
      task.agentSkillId === 'manager.core.revise' &&
      (task.agentStatus === 'queued' || task.agentStatus === 'running'),
  );
  const isRevising = !!revisionTask;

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

  async function handleSendToAgent() {
    if (!newComment.trim()) return;
    setSendingRevision(true);
    setRevisionMessage(null);
    try {
      const res = await fetch(`/api/ideas/${ideaId}/artifacts/${artifactId}/revise`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback: newComment.trim() }),
      });
      if (res.ok) {
        setNewComment('');
        void fetchComments();
        onRevisionRequested?.();
        setRevisionMessage({ type: 'success', text: t('ideas.revisionStarted') });
        setTimeout(() => setRevisionMessage(null), 4000);
      } else if (res.status === 409) {
        setRevisionMessage({ type: 'error', text: t('ideas.agentRevising') });
      } else {
        setRevisionMessage({ type: 'error', text: t('common.error') });
      }
    } catch {
      setRevisionMessage({ type: 'error', text: t('common.error') });
    } finally {
      setSendingRevision(false);
    }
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
            <div className="flex items-end gap-2">
              {artifact.authorType === 'agent' && (
                <span className="flex items-center gap-1 rounded bg-purple-100 px-2 py-1 text-xs font-medium text-purple-700">
                  <Bot className="h-3.5 w-3.5" />
                  {t('ideas.agentProducedBy')}
                </span>
              )}
              {isRevising && (
                <span className="flex items-center gap-1 rounded bg-purple-100 px-2 py-1 text-xs font-medium text-purple-600 animate-pulse">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t('ideas.agentRevising')}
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

            <div className="mt-3">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={t('ideas.revisionFeedback')}
                rows={2}
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                  className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
                >
                  {t('ideas.send')}
                </button>
                <button
                  onClick={handleSendToAgent}
                  disabled={!newComment.trim() || sendingRevision || isRevising}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-white transition-colors disabled:opacity-40',
                    'bg-purple-600 hover:bg-purple-700',
                  )}
                >
                  {sendingRevision ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                  {t('ideas.sendToAgent')}
                </button>
              </div>
              {revisionMessage && (
                <p className={cn(
                  'mt-2 text-xs',
                  revisionMessage.type === 'success' ? 'text-emerald-600' : 'text-red-600',
                )}>
                  {revisionMessage.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
