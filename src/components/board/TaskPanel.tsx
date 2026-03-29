'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  X, Maximize2, MessageSquare, Clock, Timer,
  User, Flag, CalendarDays, Gauge, Tag, Hash, Plus, Check, FileText,
  Bot, Loader2, Play, Send,
} from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { TagBadge } from '@/components/common/TagBadge';
import { formatRelativeDate, formatDate } from '@/lib/utils';
import { ESTIMATE_UNITS } from '@/lib/estimate';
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

interface StatusLogEntry {
  id: string;
  fromColumnName?: string | null;
  toColumnName: string;
  createdAt: string;
  user?: { id: string; name: string; avatarUrl?: string | null } | null;
}

interface TaskPanelProps {
  task: TaskData | null;
  projectId: string;
  open: boolean;
  onClose: () => void;
  onUpdate: (taskId: string, data: Record<string, unknown>) => void;
  onMoveTask?: (taskId: string, columnId: string, position: number) => void;
  onAgentRun?: () => void;
  members?: { id: string; name: string; avatarUrl?: string | null }[];
  sprints?: { id: string; name: string; status: string }[];
  columns?: { id: string; name: string; color?: string | null }[];
  tags?: { id: string; name: string; color?: string | null }[];
}

export function TaskPanel({
  task,
  open,
  ...props
}: TaskPanelProps) {
  if (!task) return null;

  return (
    <TaskPanelContent
      key={`${task.id}:${open ? 'open' : 'closed'}`}
      task={task}
      open={open}
      {...props}
    />
  );
}

type TaskPanelContentProps = Omit<TaskPanelProps, 'task'> & {
  task: TaskData;
};

function TaskPanelContent({
  task,
  projectId,
  open,
  onClose,
  onUpdate,
  onMoveTask,
  onAgentRun,
  members = [],
  sprints = [],
  columns = [],
  tags = [],
}: TaskPanelContentProps) {
  const router = useRouter();
  const params = useParams<{ workspaceSlug: string; projectId: string }>();
  const { t } = useLocale();

  const [comments, setComments] = useState<Comment[]>([]);
  const [statusLogs, setStatusLogs] = useState<StatusLogEntry[]>([]);
  const [newComment, setNewComment] = useState('');
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description ?? '');
  const [localTags, setLocalTags] = useState<{ id: string; name: string; color?: string | null }[]>(task.tags ?? []);
  const [agentThinking, setAgentThinking] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const commentsEndRef = useRef<HTMLDivElement>(null);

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
        const [commentsRes, statusLogRes] = await Promise.all([
          fetch(`/api/projects/${projectId}/tasks/${task.id}/comments`),
          fetch(`/api/projects/${projectId}/tasks/${task.id}/status-log`),
        ]);

        if (!cancelled && commentsRes.ok) setComments(await commentsRes.json());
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
      if (res.ok) { setNewComment(''); void fetchComments(); }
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

  async function promoteToArtifact(title: string, content: string, sourceType: string, sourceId: string) {
    try {
      await fetch(`/api/projects/${projectId}/artifacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, artifactType: 'document', sourceType, sourceId }),
      });
    } catch {}
  }

  function save(data: Record<string, unknown>) {
    onUpdate(task.id, data);
  }

  function openFullPage() {
    router.push(`/${params.workspaceSlug}/${params.projectId}/tasks/${task.id}`);
    onClose();
  }

  const tracked = computeTrackedSeconds(
    task.trackedSeconds ?? 0,
    !!task.isTimerRunning,
    task.timerStartedAt ?? null,
  );

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      )}

      {/* Panel */}
      <div
        className={cn(
          'fixed right-0 top-0 z-50 flex h-full w-[560px] max-w-[90vw] flex-col border-l border-[var(--border)] bg-white shadow-xl transition-transform duration-200 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={openFullPage}
              className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]"
              title="Открыть на отдельной странице"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-5">
            {/* Title */}
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={() => { if (editTitle !== task.title) save({ title: editTitle }); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
              className="w-full border-none text-xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
              placeholder="Название задачи"
            />

            {/* Properties table — Notion style */}
            <div className="mt-5 space-y-0">
              {/* Status */}
              <PropertyRow icon={Hash} label="Статус">
                <select
                  value={task.columnId}
                  onChange={(e) => {
                    const newColumnId = e.target.value;
                    if (newColumnId !== task.columnId && onMoveTask) {
                      onMoveTask(task.id, newColumnId, 0);
                    }
                  }}
                  className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
                >
                  {columns.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </PropertyRow>

              {/* Assignee */}
              <PropertyRow icon={User} label="Исполнитель">
                <select
                  value={task.assigneeId ?? ''}
                  onChange={(e) => save({ assigneeId: e.target.value || null })}
                  className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
                >
                  <option value="">Не назначен</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </PropertyRow>

              {/* Executor type */}
              <PropertyRow icon={Bot} label={t('tasks.executorType')}>
                <select
                  value={task.executorType ?? 'human'}
                  onChange={(e) => {
                    const val = e.target.value;
                    save({
                      executorType: val,
                      ...(val === 'human' ? { agentSkillId: null } : {}),
                    });
                  }}
                  className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
                >
                  <option value="human">{t('tasks.executorHuman')}</option>
                  <option value="agent">{t('tasks.executorAgent')}</option>
                </select>
              </PropertyRow>

              {/* Priority */}
              <PropertyRow icon={Flag} label="Приоритет">
                <select
                  value={task.priority ?? 'medium'}
                  onChange={(e) => save({ priority: e.target.value })}
                  className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
                >
                  <option value="low">Низкий</option>
                  <option value="medium">Средний</option>
                  <option value="high">Высокий</option>
                  <option value="urgent">Срочный</option>
                </select>
              </PropertyRow>

              {/* Deadline */}
              <PropertyRow icon={CalendarDays} label="Дедлайн">
                <input
                  type="date"
                  value={task.deadline ?? ''}
                  onChange={(e) => save({ deadline: e.target.value || null })}
                  className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
                />
              </PropertyRow>

              {/* Sprint */}
              <PropertyRow icon={Gauge} label="Спринт">
                <select
                  value={task.sprintId ?? ''}
                  onChange={(e) => save({ sprintId: e.target.value || null })}
                  className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
                >
                  <option value="">Бэклог</option>
                  {sprints.filter((s) => s.status !== 'completed').map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </PropertyRow>

              {/* Estimate */}
              <PropertyRow icon={Clock} label="Оценка">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={task.estimateValue ?? ''}
                    onChange={(e) => save({
                      estimateValue: e.target.value ? parseFloat(e.target.value) : null,
                      estimateUnit: task.estimateUnit ?? 'hours',
                    })}
                    className="w-20 rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
                    placeholder="—"
                  />
                  <select
                    value={task.estimateUnit ?? 'hours'}
                    onChange={(e) => save({ estimateUnit: e.target.value })}
                    className="rounded-md border-none bg-transparent py-1 text-xs text-[var(--muted)] focus:outline-none"
                  >
                    {ESTIMATE_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </PropertyRow>

              {/* Tracked time */}
              <PropertyRow icon={Timer} label="Затрачено">
                <span className={cn(
                  'text-sm',
                  task.isTimerRunning ? 'text-[#527CCA] font-medium' : 'text-[var(--foreground)]',
                )}>
                  {tracked > 0 ? formatTrackedTime(tracked) : '—'}
                  {task.isTimerRunning && <span className="ml-1 animate-pulse">●</span>}
                </span>
              </PropertyRow>

              {/* Tags */}
              <PropertyRow icon={Tag} label="Теги">
                <TagPicker
                  available={tags}
                  selected={localTags}
                  onToggle={(tagId) => {
                    const exists = localTags.some((t) => t.id === tagId);
                    let updated: typeof localTags;
                    if (exists) {
                      updated = localTags.filter((t) => t.id !== tagId);
                    } else {
                      const addedTag = tags.find((t) => t.id === tagId);
                      updated = addedTag ? [...localTags, addedTag] : localTags;
                    }
                    setLocalTags(updated);
                    save({ tagIds: updated.map((t) => t.id) });
                  }}
                />
              </PropertyRow>
            </div>

            {/* Agent info */}
            {task.executorType === 'agent' && (
              <div className="mt-4 rounded-lg border border-purple-200 bg-purple-50/50 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-700">
                      {task.agentSkillId ?? 'Agent'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {(task.agentStatus === 'running' || task.agentStatus === 'queued') && (
                      <span className="flex items-center gap-1 rounded-md bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-600">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        {task.agentStatus === 'running' ? 'Running' : 'Queued'}
                      </span>
                    )}
                    {task.agentStatus === 'done' && (
                      <span className="rounded-md bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Done</span>
                    )}
                    {task.agentStatus === 'failed' && (
                      <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Failed</span>
                    )}
                    {(task.agentStatus === 'done' || task.agentStatus === 'failed' || task.agentStatus === 'idle' || !task.agentStatus) && (
                      <button
                        onClick={async () => {
                          try {
                            await fetch(`/api/projects/${projectId}/tasks/${task.id}/run`, { method: 'POST' });
                            onAgentRun?.();
                          } catch {}
                        }}
                        className="flex items-center gap-1 rounded-md bg-purple-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-purple-700"
                      >
                        <Play className="h-3 w-3" />
                        {task.agentStatus === 'done' || task.agentStatus === 'failed' ? 'Re-run' : 'Run'}
                      </button>
                    )}
                  </div>
                </div>
                {task.agentResult && (
                  <div className="mt-3 max-h-48 overflow-y-auto rounded-md border border-purple-100 bg-white p-3 text-xs text-[var(--foreground)] whitespace-pre-wrap">
                    {task.agentResult}
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            <div className="mt-6">
              <TiptapEditor
                content={editDescription}
                onChange={(html) => setEditDescription(html)}
                onBlur={(html) => {
                  if (html !== task.description) save({ description: html });
                }}
                placeholder="Описание задачи..."
              />
            </div>

            {/* Comments */}
            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                <MessageSquare className="h-3.5 w-3.5" />
                Комментарии ({comments.length})
              </h3>

              <div className="space-y-3">
                {comments.map((comment) => {
                  const isAgent = comment.authorType === 'agent';
                  return (
                    <div
                      key={comment.id}
                      className={cn(
                        'group flex gap-2 rounded-lg p-2 -mx-2',
                        isAgent && 'bg-purple-50/60 border border-purple-100',
                      )}
                    >
                      {isAgent ? (
                        <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-purple-100">
                          <Bot className="h-3.5 w-3.5 text-purple-600" />
                        </div>
                      ) : (
                        <Avatar name={comment.author.name} avatarUrl={comment.author.avatarUrl} size="sm" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className={cn(
                            'text-sm font-medium',
                            isAgent ? 'text-purple-700' : 'text-[var(--foreground)]',
                          )}>
                            {isAgent ? t('tasks.agentAssistant') : comment.author.name}
                          </span>
                          <span className="text-xs text-[var(--muted)]">{formatRelativeDate(comment.createdAt)}</span>
                          <button
                            onClick={() => promoteToArtifact(
                              `Комментарий: ${task.title}`,
                              comment.content,
                              'task_result',
                              comment.id,
                            )}
                            className="ml-auto hidden items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[var(--accent)] hover:bg-[var(--hover-bg)] group-hover:flex"
                            title="В артефакт"
                          >
                            <FileText className="h-3 w-3" />
                          </button>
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
                <div ref={commentsEndRef} />
              </div>

              <div className="mt-3 flex gap-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAddComment();
                    }
                  }}
                  placeholder="Комментарий..."
                  rows={2}
                  className="flex-1 rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex flex-col gap-1 self-end">
                  <button
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                    className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
                    title={t('common.create')}
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={handleAskAgent}
                    disabled={!newComment.trim() || agentThinking}
                    className="flex items-center gap-1 rounded-md bg-purple-600 px-3 py-2 text-xs font-medium text-white hover:bg-purple-700 disabled:opacity-40"
                    title={t('tasks.askAgent')}
                  >
                    <Bot className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Status log */}
            {statusLogs.length > 0 && (
              <div className="mt-6 border-t border-[var(--border)] pt-5">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  История
                </h3>
                <div className="space-y-2">
                  {statusLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-2 text-xs">
                      <div className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--accent)]" />
                      <div className="flex-1">
                        <span className="text-[var(--foreground)]">
                          {log.fromColumnName && <>{log.fromColumnName} → </>}
                          <span className="font-medium">{log.toColumnName}</span>
                        </span>
                        <span className="ml-2 text-[var(--muted)]">
                          {formatDate(log.createdAt)}{' '}
                          {new Date(log.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {log.user && (
                          <span className="ml-1 text-[var(--muted)]">· {log.user.name}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function PropertyRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md px-1 py-1.5 hover:bg-[var(--hover-bg)]">
      <div className="flex w-32 flex-shrink-0 items-center gap-2 text-xs text-[var(--muted)]">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function TagPicker({
  available,
  selected,
  onToggle,
}: {
  available: { id: string; name: string; color?: string | null }[];
  selected: { id: string; name: string; color?: string | null }[];
  onToggle: (tagId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const selectedIds = new Set(selected.map((t) => t.id));

  return (
    <div ref={ref} className="relative">
      <div className="flex flex-wrap items-center gap-1">
        {selected.map((tag) => (
          <TagBadge
            key={tag.id}
            name={tag.name}
            color={tag.color}
            onRemove={() => onToggle(tag.id)}
          />
        ))}
        <button
          onClick={() => setOpen(!open)}
          className="inline-flex items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-xs text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]"
        >
          <Plus className="h-3 w-3" />
          {selected.length === 0 && 'Добавить'}
        </button>
      </div>

      {open && available.length > 0 && (
        <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-md border border-[var(--border)] bg-white py-1 shadow-lg">
          {available.map((tag) => {
            const isSelected = selectedIds.has(tag.id);
            return (
              <button
                key={tag.id}
                onClick={() => onToggle(tag.id)}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-[var(--hover-bg)]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: tag.color ?? '#91918e' }}
                />
                <span className="flex-1 truncate text-[var(--foreground)]">{tag.name}</span>
                {isSelected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
              </button>
            );
          })}
        </div>
      )}

      {open && available.length === 0 && (
        <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-md border border-[var(--border)] bg-white p-3 text-xs text-[var(--muted)] shadow-lg">
          Нет тегов. Создайте их в настройках проекта.
        </div>
      )}
    </div>
  );
}
