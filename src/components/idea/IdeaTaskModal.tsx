'use client';

import { useCallback, useEffect, useState } from 'react';
import { X, MessageSquare, Play, Loader2, Bot, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { SimpleMarkdown } from '@/components/common/SimpleMarkdown';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { formatRelativeDate, cn } from '@/lib/utils';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';
import type { MessageKey } from '@/lib/i18n/messages';

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string | null };
}

interface IdeaTaskModalProps {
  ideaId: string;
  task: IdeaTaskData | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (taskId: string, data: Record<string, unknown>) => Promise<unknown>;
  onRefreshTask?: () => void;
}

const AGENT_STATUS_LABELS: Record<string, MessageKey> = {
  idle: 'ideas.agentStatusIdle',
  queued: 'ideas.agentStatusQueued',
  running: 'ideas.agentStatusRunning',
  done: 'ideas.agentStatusDone',
  failed: 'ideas.agentStatusFailed',
};

const SKILL_LABELS: Record<string, MessageKey> = {
  'manager.core.brainstorm': 'ideas.agentSkillBrainstorm',
  'manager.core.plan': 'ideas.agentSkillPlan',
  'manager.core.execute': 'ideas.agentSkillExecute',
  'manager.core.revise': 'ideas.agentSkillRevise',
};
const SKILL_OPTIONS = ['manager.core.brainstorm', 'manager.core.plan', 'manager.core.execute'] as const;

const STATUS_OPTIONS: Array<{ value: NonNullable<IdeaTaskData['status']>; labelKey: 'ideas.taskStatusTodo' | 'ideas.taskStatusInProgress' | 'ideas.taskStatusReview' | 'ideas.taskStatusDone' }> = [
  { value: 'todo', labelKey: 'ideas.taskStatusTodo' },
  { value: 'in_progress', labelKey: 'ideas.taskStatusInProgress' },
  { value: 'review', labelKey: 'ideas.taskStatusReview' },
  { value: 'done', labelKey: 'ideas.taskStatusDone' },
];

export function IdeaTaskModal({ ideaId, task, open, onClose, onUpdate, onRefreshTask }: IdeaTaskModalProps) {
  const { t } = useLocale();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    if (!task) return;
    setEditTitle(task.title);
    setEditDescription(task.description ?? '');
  }, [task]);

  const fetchComments = useCallback(async () => {
    if (!task) return;
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments?ideaTaskId=${task.id}`);
      if (res.ok) setComments(await res.json());
    } catch {}
  }, [ideaId, task]);

  useEffect(() => {
    if (!open || !task) return;
    void fetchComments();
  }, [open, task, fetchComments]);

  const [rerunning, setRerunning] = useState(false);

  if (!open || !task) return null;
  const taskId = task.id;

  async function save(update: Record<string, unknown>) {
    await onUpdate(taskId, update);
  }

  async function handleRunAgent() {
    setRerunning(true);
    try {
      const res = await fetch(`/api/ideas/${ideaId}/tasks/${taskId}/run`, { method: 'POST' });
      if (res.ok) {
        onRefreshTask?.();
      }
    } catch {} finally {
      setRerunning(false);
    }
  }

  async function handleAddComment() {
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newComment.trim(),
          ideaTaskId: taskId,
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
              if (title && title !== task.title) void save({ title });
            }}
            className="w-full border-none pr-8 text-2xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
            placeholder={t('ideas.tasks')}
          />

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <div className="mb-1 text-xs text-[var(--muted)]">{t('ideas.status')}</div>
              <select
                value={task.status ?? 'todo'}
                onChange={(e) => void save({ status: e.target.value })}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status.value} value={status.value}>
                    {t(status.labelKey)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 text-xs text-[var(--muted)]">{t('ideas.priority')}</div>
              <select
                value={task.priority ?? 'medium'}
                onChange={(e) => void save({ priority: e.target.value })}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="low">{t('priority.low')}</option>
                <option value="medium">{t('priority.medium')}</option>
                <option value="high">{t('priority.high')}</option>
                <option value="urgent">{t('priority.urgent')}</option>
              </select>
            </div>

            <div>
              <div className="mb-1 text-xs text-[var(--muted)]">{t('ideas.executorHuman')}/{t('ideas.executorAgent')}</div>
              <select
                value={task.executorType ?? 'human'}
                onChange={(e) => {
                  const executorType = e.target.value;
                  if (executorType === 'agent') {
                    void save({ executorType, agentSkillId: task.agentSkillId ?? SKILL_OPTIONS[0] });
                    return;
                  }
                  void save({ executorType });
                }}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="human">{t('ideas.executorHuman')}</option>
                <option value="agent">{t('ideas.executorAgent')}</option>
              </select>
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-2 text-sm font-medium text-[var(--foreground)]">
              {task.executorType === 'agent' ? t('ideas.agentPrompt') : t('ideas.description')}
            </div>
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              onBlur={() => {
                const description = editDescription.trim();
                const current = task.description ?? '';
                if (description !== current) {
                  void save({ description: description || null });
                }
              }}
              rows={task.executorType === 'agent' ? 3 : 5}
              className={cn(
                'w-full rounded-md border px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none',
                task.executorType === 'agent'
                  ? 'border-purple-200 bg-purple-50/30 focus:border-purple-400'
                  : 'border-[var(--border)] focus:border-[var(--accent)]',
              )}
              placeholder={task.executorType === 'agent' ? t('ideas.agentPromptPlaceholder') : t('ideas.description')}
            />
            {task.executorType === 'agent' && (
              <p className="mt-1 text-[10px] text-[var(--muted)]">{t('ideas.agentPromptHint')}</p>
            )}
          </div>

          {task.executorType === 'agent' && (
            <div className="mt-5 rounded-lg border border-purple-200 overflow-hidden">
              <div className="border-b border-purple-100 bg-white px-4 py-3">
                <div className="mb-1 text-xs text-[var(--muted)]">{t('ideas.executorAgent')}</div>
                <select
                  value={task.agentSkillId ?? SKILL_OPTIONS[0]}
                  onChange={(e) => void save({ agentSkillId: e.target.value })}
                  className="w-full rounded-md border border-purple-200 bg-purple-50/30 px-3 py-2 text-sm text-[var(--foreground)] focus:border-purple-400 focus:outline-none"
                >
                  {SKILL_OPTIONS.map((skillId) => (
                    <option key={skillId} value={skillId}>
                      {t(SKILL_LABELS[skillId])}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between bg-purple-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-purple-600" />
                  <span className="text-sm font-medium text-purple-900">{t('ideas.executorAgent')}</span>
                  {task.agentSkillId && SKILL_LABELS[task.agentSkillId] && (
                    <span className="rounded-full bg-purple-200 px-2 py-0.5 text-[10px] font-medium text-purple-800">
                      {t(SKILL_LABELS[task.agentSkillId])}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {task.agentStatus && AGENT_STATUS_LABELS[task.agentStatus] && (
                    <span className={cn(
                      'flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                      task.agentStatus === 'done' && 'bg-emerald-100 text-emerald-700',
                      task.agentStatus === 'failed' && 'bg-red-100 text-red-700',
                      (task.agentStatus === 'queued' || task.agentStatus === 'running') && 'bg-purple-100 text-purple-700',
                      task.agentStatus === 'idle' && 'bg-gray-100 text-gray-600',
                    )}>
                      {task.agentStatus === 'done' && <CheckCircle2 className="h-3 w-3" />}
                      {task.agentStatus === 'failed' && <XCircle className="h-3 w-3" />}
                      {(task.agentStatus === 'queued' || task.agentStatus === 'running') && <Loader2 className="h-3 w-3 animate-spin" />}
                      {t(AGENT_STATUS_LABELS[task.agentStatus])}
                    </span>
                  )}
                  {(task.agentStatus === 'idle' || task.agentStatus === 'done' || task.agentStatus === 'failed') && (
                    <button
                      onClick={handleRunAgent}
                      disabled={rerunning}
                      className="flex items-center gap-1 rounded-md bg-purple-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                    >
                      {rerunning ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                      {task.agentStatus === 'idle' ? t('ideas.agentLaunch') : t('ideas.agentRerun')}
                    </button>
                  )}
                </div>
              </div>

              {(task.agentStatus === 'queued' || task.agentStatus === 'running') && (
                <div className="flex items-center gap-2 bg-purple-50/50 px-4 py-3">
                  <Loader2 className="h-4 w-4 animate-spin text-purple-500" />
                  <span className="text-xs text-purple-700">{t('ideas.agentRunning')}</span>
                </div>
              )}

              {task.agentStatus === 'failed' && task.agentResult && (
                <div className="flex items-start gap-2 border-t border-red-100 bg-red-50 px-4 py-3">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                  <p className="text-xs text-red-700">{task.agentResult}</p>
                </div>
              )}

              {task.agentStatus === 'done' && task.agentResult && (
                <div className="border-t border-purple-100 bg-white px-4 py-4">
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    {t('ideas.agentResult')}
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    <SimpleMarkdown content={task.agentResult} />
                  </div>
                </div>
              )}

              {task.agentStatus === 'done' && !task.agentResult && (
                <div className="border-t border-purple-100 bg-white px-4 py-3">
                  <p className="text-xs text-[var(--muted)]">{t('ideas.agentNoResult')}</p>
                </div>
              )}
            </div>
          )}

          {task.priority ? (
            <div className="mt-3">
              <PriorityBadge priority={task.priority} />
            </div>
          ) : null}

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
