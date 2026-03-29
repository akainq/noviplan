'use client';

import { useState, useEffect, useCallback } from 'react';
import { MessageSquare } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { formatRelativeDate } from '@/lib/utils';

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  authorType?: string | null;
  author: { id: string; name: string; avatarUrl?: string | null };
}

interface IdeaCommentsProps {
  ideaId: string;
}

export function IdeaComments({ ideaId }: IdeaCommentsProps) {
  const { t } = useLocale();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments`);
      if (res.ok) setComments(await res.json());
    } catch {}
  }, [ideaId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  async function handleAddComment() {
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment }),
      });
      if (res.ok) {
        setNewComment('');
        void fetchComments();
      }
    } catch {}
  }

  return (
    <div className="border-t border-[var(--border)] pt-5">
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
  );
}
