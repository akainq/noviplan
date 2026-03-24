'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { X, MessageSquare, Paperclip, Clock, ArrowRight, Timer, Bot, Loader2, Send } from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { Avatar } from '@/components/common/Avatar';
import { TagBadge } from '@/components/common/TagBadge';
import { formatRelativeDate, formatDate } from '@/lib/utils';
import { formatEstimate } from '@/lib/estimate';
import { computeTrackedSeconds, formatTrackedTime } from '@/lib/time-tracking';
import { TiptapEditor } from '@/components/editor/TiptapEditor';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { TaskData } from './TaskCard';

interface Comment {
  id: string;
  content: string;
  authorType?: 'human' | 'agent' | null;
  createdAt: string;
  author: { id: string; name: string; avatarUrl?: string | null };
}

interface Attachment {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  url: string;
  createdAt: string;
}

interface StatusLogEntry {
  id: string;
  fromColumnName?: string | null;
  toColumnName: string;
  createdAt: string;
  user?: { id: string; name: string; avatarUrl?: string | null } | null;
}

interface TaskModalProps {
  task: TaskData | null;
  projectId: string;
  open: boolean;
  onClose: () => void;
  onUpdate: (taskId: string, data: Partial<TaskData>) => void;
  members?: { id: string; name: string; avatarUrl?: string | null }[];
  allTags?: { id: string; name: string; color?: string | null }[];
}

export function TaskModal({
  task,
  open,
  ...props
}: TaskModalProps) {
  if (!open || !task) return null;

  return (
    <TaskModalContent
      key={`${task.id}:${open ? 'open' : 'closed'}`}
      task={task}
      open={open}
      {...props}
    />
  );
}

type TaskModalContentProps = Omit<TaskModalProps, 'task'> & {
  task: TaskData;
};

function TaskModalContent({
  task,
  projectId,
  open,
  onClose,
  onUpdate,
}: TaskModalContentProps) {
  const { t } = useLocale();
  const [comments, setComments] = useState<Comment[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [statusLogs, setStatusLogs] = useState<StatusLogEntry[]>([]);
  const [newComment, setNewComment] = useState('');
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description ?? '');
  const [agentThinking, setAgentThinking] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${task.id}/comments`);
      if (res.ok) setComments(await res.json());
    } catch {}
  }, [projectId, task.id]);

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    setAgentThinking(false);
  }, []);

  const startPolling = useCallback(() => {
    stopPolling();
    setAgentThinking(true);
    const prevCount = comments.length;
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}/tasks/${task.id}/comments`);
        if (res.ok) {
          const data: Comment[] = await res.json();
          setComments(data);
          const hasAgentReply = data.length > prevCount && data.some(
            (c, i) => i >= prevCount && c.authorType === 'agent',
          );
          if (hasAgentReply) {
            stopPolling();
          }
        }
      } catch {}
    }, 3000);
  }, [projectId, task.id, comments.length, stopPolling]);

  useEffect(() => {
    return () => { stopPolling(); };
  }, [stopPolling]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    void (async () => {
      try {
        const [commentsRes, attachmentsRes, statusLogRes] = await Promise.all([
          fetch(`/api/projects/${projectId}/tasks/${task.id}/comments`),
          fetch(`/api/projects/${projectId}/tasks/${task.id}/attachments`),
          fetch(`/api/projects/${projectId}/tasks/${task.id}/status-log`),
        ]);

        if (!cancelled && commentsRes.ok) setComments(await commentsRes.json());
        if (!cancelled && attachmentsRes.ok) setAttachments(await attachmentsRes.json());
        if (!cancelled && statusLogRes.ok) setStatusLogs(await statusLogRes.json());
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [open, projectId, task.id]);

  async function handleAddComment() {
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${task.id}/comments`, {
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

  async function handleAskAgent() {
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${task.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment, mentionAgent: true }),
      });
      if (res.ok) {
        setNewComment('');
        void fetchComments();
        const data = await res.json();
        if (data.agentTriggered) {
          startPolling();
        }
      }
    } catch {}
  }

  function handleSaveTitle() {
    if (editTitle === task.title) return;
    onUpdate(task.id, { title: editTitle });
  }

  function handleSaveDescription(html: string) {
    if (html === task.description) return;
    setEditDescription(html);
    onUpdate(task.id, { description: html });
  }

  const tracked = computeTrackedSeconds(
    task.trackedSeconds ?? 0,
    !!task.isTimerRunning,
    task.timerStartedAt ?? null,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 pt-12">
      <div className="relative w-full max-w-4xl rounded-lg border border-[var(--border)] bg-white shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-md p-1 text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex">
          {/* Main content — left */}
          <div className="flex-1 p-8 pr-4">
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleSaveTitle}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSaveTitle(); (e.target as HTMLInputElement).blur(); } }}
              className="w-full border-none text-2xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
              placeholder="Название задачи"
            />

            {/* Meta badges */}
            <div className="mt-4 flex flex-wrap gap-3">
              {task.priority && <PriorityBadge priority={task.priority} showLabel />}

              {task.estimateValue && task.estimateUnit && (
                <span className="rounded bg-[#f1f1ef] px-1.5 py-0.5 text-xs font-medium text-[var(--muted)]">
                  {formatEstimate(task.estimateValue, task.estimateUnit)}
                </span>
              )}

              {tracked > 0 && (
                <span className="flex items-center gap-1 rounded bg-[#D3E5EF] px-1.5 py-0.5 text-xs font-medium text-[#527CCA]">
                  <Timer className="h-3 w-3" />
                  {formatTrackedTime(tracked)}
                  {task.isTimerRunning && <span className="animate-pulse">●</span>}
                </span>
              )}

              {task.assignee && (
                <div className="flex items-center gap-1.5 text-sm text-[var(--muted)]">
                  <Avatar name={task.assignee.name} avatarUrl={task.assignee.avatarUrl} size="sm" />
                  {task.assignee.name}
                </div>
              )}

              {task.deadline && (
                <span className="flex items-center gap-1 text-sm text-[var(--muted)]">
                  <Clock className="h-3.5 w-3.5" />
                  {task.deadline}
                </span>
              )}

              {task.executorType === 'agent' && (
                <span className="flex items-center gap-1 rounded bg-purple-100 px-1.5 py-0.5 text-xs font-medium text-purple-700">
                  <Bot className="h-3 w-3" />
                  {t('tasks.executorAgent')}
                </span>
              )}
            </div>

            {task.tags && task.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {task.tags.map((tag) => (
                  <TagBadge key={tag.id} name={tag.name} color={tag.color} />
                ))}
              </div>
            )}

            {/* Description */}
            <div className="mt-6">
              <h3 className="mb-2 text-sm font-medium text-[var(--muted)]">Описание</h3>
              <TiptapEditor
                content={editDescription}
                onChange={(html) => setEditDescription(html)}
                onBlur={handleSaveDescription}
                placeholder="Описание задачи..."
              />
            </div>

            {/* Attachments */}
            {attachments.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[var(--muted)]">
                  <Paperclip className="h-3.5 w-3.5" />
                  Файлы ({attachments.length})
                </h3>
                <div className="space-y-1">
                  {attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-[var(--foreground)] transition-colors hover:bg-[var(--hover-bg)]"
                    >
                      <Paperclip className="h-3.5 w-3.5 text-[var(--muted)]" />
                      {att.fileName}
                      <span className="text-xs text-[var(--muted)]">{(att.fileSize / 1024).toFixed(0)} КБ</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            <div className="mt-6 border-t border-[var(--border)] pt-6">
              <h3 className="mb-3 flex items-center gap-1.5 text-sm font-medium text-[var(--muted)]">
                <MessageSquare className="h-3.5 w-3.5" />
                Комментарии ({comments.length})
              </h3>

              <div className="space-y-4">
                {comments.map((comment) => {
                  const isAgent = comment.authorType === 'agent';
                  return (
                    <div
                      key={comment.id}
                      className={cn(
                        'flex gap-2 rounded-lg p-2 -mx-2',
                        isAgent && 'bg-purple-50/60 border border-purple-100',
                      )}
                    >
                      {isAgent ? (
                        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-purple-100">
                          <Bot className="h-4 w-4 text-purple-600" />
                        </div>
                      ) : (
                        <Avatar name={comment.author.name} avatarUrl={comment.author.avatarUrl} size="sm" />
                      )}
                      <div className="flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className={cn(
                            'text-sm font-medium',
                            isAgent ? 'text-purple-700' : 'text-[var(--foreground)]',
                          )}>
                            {isAgent ? t('tasks.agentAssistant') : comment.author.name}
                          </span>
                          <span className="text-xs text-[var(--muted)]">{formatRelativeDate(comment.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap text-sm text-[var(--foreground)]">{comment.content}</p>
                      </div>
                    </div>
                  );
                })}
                {agentThinking && (
                  <div className="flex items-center gap-2 rounded-lg border border-purple-100 bg-purple-50/60 p-3 -mx-2">
                    <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                    <span className="text-sm text-purple-600">{t('tasks.agentThinking')}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAddComment();
                    }
                  }}
                  placeholder="Написать комментарий..."
                  rows={2}
                  className="flex-1 rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex flex-col gap-1 self-end">
                  <button
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                    className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:opacity-40"
                    title={t('common.create')}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={handleAskAgent}
                    disabled={!newComment.trim() || agentThinking}
                    className="flex items-center justify-center gap-1 rounded-md bg-purple-600 px-4 py-2 text-xs font-medium text-white hover:bg-purple-700 disabled:opacity-40"
                    title={t('tasks.askAgent')}
                  >
                    <Bot className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Status history — right sidebar */}
          <div className="w-72 border-l border-[var(--border)] bg-[var(--sidebar-bg)] p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              История статусов
            </h3>

            {statusLogs.length > 0 ? (
              <div className="mt-4 space-y-0">
                {statusLogs.map((log, i) => (
                  <div key={log.id} className="relative flex gap-3 pb-4">
                    {i < statusLogs.length - 1 && (
                      <div className="absolute left-[7px] top-5 h-full w-px bg-[var(--border)]" />
                    )}
                    <div className="relative z-10 mt-1 h-3.5 w-3.5 flex-shrink-0 rounded-full border-2 border-[var(--accent)] bg-white" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 text-xs text-[var(--foreground)]">
                        {log.fromColumnName && (
                          <>
                            <span className="truncate font-medium">{log.fromColumnName}</span>
                            <ArrowRight className="h-3 w-3 flex-shrink-0 text-[var(--muted)]" />
                          </>
                        )}
                        <span className="truncate font-medium">{log.toColumnName}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[var(--muted)]">
                        {formatDate(log.createdAt)}{' '}
                        {new Date(log.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      {log.user && (
                        <div className="mt-1 flex items-center gap-1">
                          <Avatar name={log.user.name} avatarUrl={log.user.avatarUrl} size="sm" />
                          <span className="text-[10px] text-[var(--muted)]">{log.user.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-[var(--muted)] italic">
                Задача ещё не перемещалась
              </p>
            )}

            {/* Time tracking summary */}
            {tracked > 0 && (
              <div className="mt-6 border-t border-[var(--border)] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Затрачено времени
                </h3>
                <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                  {formatTrackedTime(tracked)}
                </p>
                {task.isTimerRunning && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#527CCA]">
                    <span className="animate-pulse">●</span> Таймер запущен
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
