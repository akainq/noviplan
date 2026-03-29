'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Clock, Timer,
  User, Flag, CalendarDays, Gauge, Tag, Hash, Trash2, Plus, Check, FileText,
  Bot, Loader2, Send,
} from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { TagBadge } from '@/components/common/TagBadge';
import { formatRelativeDate, formatDate } from '@/lib/utils';
import { ESTIMATE_UNITS } from '@/lib/estimate';
import { computeTrackedSeconds, formatTrackedTime } from '@/lib/time-tracking';
import { TiptapEditor } from '@/components/editor/TiptapEditor';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { TaskData } from '@/components/board/TaskCard';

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

export default function TaskFullPage() {
  const { workspaceSlug, projectId, taskId } = useParams<{
    workspaceSlug: string;
    projectId: string;
    taskId: string;
  }>();
  const router = useRouter();
  const { t } = useLocale();

  const [task, setTask] = useState<TaskData | null>(null);
  const [columns, setColumns] = useState<{ id: string; name: string; color?: string | null }[]>([]);
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  const [sprints, setSprints] = useState<{ id: string; name: string; status: string }[]>([]);
  const [projectTags, setProjectTags] = useState<{ id: string; name: string; color: string | null }[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [statusLogs, setStatusLogs] = useState<StatusLogEntry[]>([]);
  const [newComment, setNewComment] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [agentThinking, setAgentThinking] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
        const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`);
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
  }, [projectId, taskId, comments.length, stopPolling]);

  useEffect(() => {
    return () => { stopPolling(); };
  }, [stopPolling]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const taskRes = await fetch(`/api/projects/${projectId}/tasks/${taskId}`);
        if (taskRes.ok && !cancelled) {
          const data = await taskRes.json();
          setTask(data);
          setEditTitle(data.title);
          setEditDescription(data.description ?? '');
        }

        const [columnsRes, sprintsRes, tagsRes, commentsRes, statusLogRes] = await Promise.all([
          fetch(`/api/projects/${projectId}/columns`),
          fetch(`/api/projects/${projectId}/sprints`),
          fetch(`/api/projects/${projectId}/tags`),
          fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`),
          fetch(`/api/projects/${projectId}/tasks/${taskId}/status-log`),
        ]);

        if (!cancelled && columnsRes.ok) setColumns(await columnsRes.json());
        if (!cancelled && sprintsRes.ok) setSprints(await sprintsRes.json());
        if (!cancelled && tagsRes.ok) setProjectTags(await tagsRes.json());
        if (!cancelled && commentsRes.ok) setComments(await commentsRes.json());
        if (!cancelled && statusLogRes.ok) setStatusLogs(await statusLogRes.json());

        const workspacesRes = await fetch('/api/workspaces');
        if (!workspacesRes.ok || cancelled) return;
        const workspaces: { id: string; slug: string }[] = await workspacesRes.json();
        const workspace = workspaces.find((item) => item.slug === workspaceSlug);
        if (!workspace) return;

        const membersRes = await fetch(`/api/workspaces/${workspace.id}/members`);
        if (!membersRes.ok || cancelled) return;
        const membersData: { user: { id: string; name: string } }[] = await membersRes.json();
        setMembers(membersData.map((item) => item.user));
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId, taskId, workspaceSlug]);

  async function save(data: Record<string, unknown>) {
    if (!task) return;
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setTask((prev) => prev ? { ...prev, ...updated } : null);
    }
  }

  async function handleDelete() {
    if (!confirm('Удалить задачу?')) return;
    await fetch(`/api/projects/${projectId}/tasks/${taskId}`, { method: 'DELETE' });
    router.push(`/${workspaceSlug}/${projectId}/board`);
  }

  async function promoteToArtifact(title: string, content: string, sourceId: string) {
    try {
      await fetch(`/api/projects/${projectId}/artifacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, artifactType: 'document', sourceType: 'task_result', sourceId }),
      });
    } catch {}
  }

  async function handleAddComment() {
    if (!newComment.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newComment }),
    });
    if (res.ok) {
      setNewComment('');
      const updated = await fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`);
      if (updated.ok) setComments(await updated.json());
    }
  }

  async function handleAskAgent() {
    if (!newComment.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newComment, mentionAgent: true }),
    });
    if (res.ok) {
      setNewComment('');
      const updated = await fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`);
      if (updated.ok) setComments(await updated.json());
      const data = await res.json();
      if (data.agentTriggered) {
        startPolling();
      }
    }
  }

  if (!task) {
    return <div className="py-12 text-center text-[var(--muted)]">Загрузка...</div>;
  }

  const tracked = computeTrackedSeconds(
    task.trackedSeconds ?? 0,
    !!task.isTimerRunning,
    task.timerStartedAt ?? null,
  );

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={() => router.push(`/${workspaceSlug}/${projectId}/board`)}
          className="flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Доска
        </button>
        <button
          onClick={handleDelete}
          className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-red-500"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex gap-8">
        {/* Main content */}
        <div className="flex-1 min-w-0">
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={() => { if (editTitle !== task.title) save({ title: editTitle }); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
            className="w-full border-none text-2xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
            placeholder="Название задачи"
          />

          {/* Properties */}
          <div className="mt-5 space-y-0">
            <PropRow icon={Hash} label="Статус">
              <select value={task.columnId} onChange={(e) => save({ columnId: e.target.value })} className="prop-select">
                {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </PropRow>
            <PropRow icon={User} label="Исполнитель">
              <select value={task.assigneeId ?? ''} onChange={(e) => save({ assigneeId: e.target.value || null })} className="prop-select">
                <option value="">Не назначен</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </PropRow>
            <PropRow icon={Bot} label={t('tasks.executorType')}>
              <select
                value={task.executorType ?? 'human'}
                onChange={(e) => {
                  const val = e.target.value;
                  save({
                    executorType: val,
                    ...(val === 'human' ? { agentSkillId: null } : {}),
                  });
                }}
                className="prop-select"
              >
                <option value="human">{t('tasks.executorHuman')}</option>
                <option value="agent">{t('tasks.executorAgent')}</option>
              </select>
            </PropRow>
            <PropRow icon={Flag} label="Приоритет">
              <select value={task.priority ?? 'medium'} onChange={(e) => save({ priority: e.target.value })} className="prop-select">
                <option value="low">Низкий</option>
                <option value="medium">Средний</option>
                <option value="high">Высокий</option>
                <option value="urgent">Срочный</option>
              </select>
            </PropRow>
            <PropRow icon={CalendarDays} label="Дедлайн">
              <input type="date" value={task.deadline ?? ''} onChange={(e) => save({ deadline: e.target.value || null })} className="prop-select" />
            </PropRow>
            <PropRow icon={Gauge} label="Спринт">
              <select value={task.sprintId ?? ''} onChange={(e) => save({ sprintId: e.target.value || null })} className="prop-select">
                <option value="">Бэклог</option>
                {sprints.filter((s) => s.status !== 'completed').map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </PropRow>
            <PropRow icon={Clock} label="Оценка">
              <div className="flex items-center gap-2">
                <input type="number" min="0" step="0.5" value={task.estimateValue ?? ''} onChange={(e) => save({ estimateValue: e.target.value ? parseFloat(e.target.value) : null, estimateUnit: task.estimateUnit ?? 'hours' })} className="w-20 prop-select" placeholder="—" />
                <select value={task.estimateUnit ?? 'hours'} onChange={(e) => save({ estimateUnit: e.target.value })} className="prop-select text-xs">
                  {ESTIMATE_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                </select>
              </div>
            </PropRow>
            <PropRow icon={Timer} label="Затрачено">
              <span className={cn('text-sm', task.isTimerRunning ? 'text-[#527CCA] font-medium' : 'text-[var(--foreground)]')}>
                {tracked > 0 ? formatTrackedTime(tracked) : '—'}
                {task.isTimerRunning && <span className="ml-1 animate-pulse">●</span>}
              </span>
            </PropRow>
            <PropRow icon={Tag} label="Теги">
              <FullPageTagPicker
                available={projectTags}
                selected={task.tags ?? []}
                onToggle={(tagId) => {
                  const current = task.tags ?? [];
                  const exists = current.some((tg) => tg.id === tagId);
                  const newTagIds = exists
                    ? current.filter((tg) => tg.id !== tagId).map((tg) => tg.id)
                    : [...current.map((tg) => tg.id), tagId];
                  save({ tagIds: newTagIds });
                  if (exists) {
                    setTask((prev) => prev ? { ...prev, tags: (prev.tags ?? []).filter((tg) => tg.id !== tagId) } : prev);
                  } else {
                    const addedTag = projectTags.find((tg) => tg.id === tagId);
                    if (addedTag) {
                      setTask((prev) => prev ? { ...prev, tags: [...(prev.tags ?? []), addedTag] } : prev);
                    }
                  }
                }}
              />
            </PropRow>
          </div>

          {/* Description */}
          <div className="mt-8">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Описание</h3>
            <TiptapEditor
              content={editDescription}
              onChange={(html) => setEditDescription(html)}
              onBlur={(html) => { if (html !== task.description) save({ description: html }); }}
              placeholder="Описание задачи..."
            />
          </div>

          {/* Comments */}
          <div className="mt-8 border-t border-[var(--border)] pt-6">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Комментарии ({comments.length})
            </h3>

            <div className="space-y-4">
              {comments.map((c) => {
                const isAgent = c.authorType === 'agent';
                return (
                  <div
                    key={c.id}
                    className={cn(
                      'group flex gap-2 rounded-lg p-2 -mx-2',
                      isAgent && 'bg-purple-50/60 border border-purple-100',
                    )}
                  >
                    {isAgent ? (
                      <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-purple-100">
                        <Bot className="h-4 w-4 text-purple-600" />
                      </div>
                    ) : (
                      <Avatar name={c.author.name} avatarUrl={c.author.avatarUrl} size="sm" />
                    )}
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className={cn(
                          'text-sm font-medium',
                          isAgent ? 'text-purple-700' : 'text-[var(--foreground)]',
                        )}>
                          {isAgent ? t('tasks.agentAssistant') : c.author.name}
                        </span>
                        <span className="text-xs text-[var(--muted)]">{formatRelativeDate(c.createdAt)}</span>
                        <button
                          onClick={() => promoteToArtifact(
                            `Комментарий: ${task.title}`,
                            c.content,
                            c.id,
                          )}
                          className="ml-auto hidden items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[var(--accent)] hover:bg-[var(--hover-bg)] group-hover:flex"
                          title="В артефакт"
                        >
                          <FileText className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap text-sm text-[var(--foreground)]">{c.content}</p>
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
                placeholder="Комментарий..."
                rows={2}
                className="flex-1 rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <div className="flex flex-col gap-1 self-end">
                <button
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                  className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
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

        {/* Right sidebar — status log */}
        <div className="w-56 flex-shrink-0">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">История</h3>

          {statusLogs.length > 0 ? (
            <div className="mt-3 space-y-3">
              {statusLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-2 text-xs">
                  <div className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[var(--accent)]" />
                  <div>
                    <div className="text-[var(--foreground)]">
                      {log.fromColumnName && <>{log.fromColumnName} → </>}
                      <span className="font-medium">{log.toColumnName}</span>
                    </div>
                    <div className="mt-0.5 text-[var(--muted)]">
                      {formatDate(log.createdAt)}{' '}
                      {new Date(log.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    {log.user && <div className="text-[var(--muted)]">{log.user.name}</div>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-[var(--muted)] italic">Нет перемещений</p>
          )}

          {tracked > 0 && (
            <div className="mt-6 border-t border-[var(--border)] pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Время</h3>
              <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">{formatTrackedTime(tracked)}</p>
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
  );
}

function PropRow({ icon: Icon, label, children }: { icon: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-md px-1 py-1.5 hover:bg-[var(--hover-bg)]">
      <div className="flex w-32 flex-shrink-0 items-center gap-2 text-xs text-[var(--muted)]">
        <Icon className="h-3.5 w-3.5" />{label}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function FullPageTagPicker({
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

  const selectedIds = new Set(selected.map((tg) => tg.id));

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
