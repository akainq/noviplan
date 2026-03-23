'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, ChevronRight, ChevronLeft, Check, FileText, Bot, MessageSquare } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import type { IdeaArtifactData } from '@/hooks/useIdeaArtifacts';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';

interface IdeaCommentData {
  id: string;
  ideaId: string;
  ideaTaskId?: string | null;
  content: string;
  authorType?: 'human' | 'agent' | null;
  createdAt?: string;
  author?: { id: string; name: string; avatarUrl?: string | null } | null;
}

interface SelectedItem {
  sourceType: 'idea_artifact' | 'idea_comment' | 'agent_result';
  sourceId: string;
  title: string;
  content: string;
  artifactType?: string;
}

interface PromoteWizardProps {
  open: boolean;
  ideaId: string;
  ideaTitle: string;
  artifacts: IdeaArtifactData[];
  tasks: IdeaTaskData[];
  onClose: () => void;
  onSubmit: (data: {
    decision: string;
    decisionNote?: string;
    projectName?: string;
    projectPrefix?: string;
    selectedArtifacts?: SelectedItem[];
  }) => void;
}

const STEPS = ['ideas.promoteWizardStep1', 'ideas.promoteWizardStep2', 'ideas.promoteWizardStep3'] as const;

export function PromoteWizard({ open, ideaId, ideaTitle, artifacts, tasks, onClose, onSubmit }: PromoteWizardProps) {
  const { t } = useLocale();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const [projectName, setProjectName] = useState(ideaTitle);
  const [projectPrefix, setProjectPrefix] = useState('');
  const [decisionNote, setDecisionNote] = useState('');

  const [comments, setComments] = useState<IdeaCommentData[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [editedTitles, setEditedTitles] = useState<Record<string, string>>({});

  const agentResults = tasks.filter((t) => t.agentResult && t.agentResult.trim());

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments`);
      if (res.ok) setComments(await res.json());
    } catch { /* ignore */ }
  }, [ideaId]);

  useEffect(() => {
    if (open) {
      fetchComments();
      setStep(0);
      setProjectName(ideaTitle);
      setProjectPrefix('');
      setDecisionNote('');
      setSelected(new Set());
      setExpandedItems(new Set());
      setEditedTitles({});
    }
  }, [open, ideaTitle, fetchComments]);

  if (!open) return null;

  const allSourceKeys: string[] = [
    ...artifacts.map((a) => `artifact:${a.id}`),
    ...agentResults.map((t) => `agent:${t.id}`),
    ...comments.map((c) => `comment:${c.id}`),
  ];
  const totalSources = allSourceKeys.length;

  function toggleItem(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === totalSources) {
      setSelected(new Set());
    } else {
      setSelected(new Set(allSourceKeys));
    }
  }

  function toggleExpanded(key: string) {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function buildSelectedArtifacts(): SelectedItem[] {
    const items: SelectedItem[] = [];
    for (const key of selected) {
      const [type, id] = key.split(':');
      if (type === 'artifact') {
        const a = artifacts.find((x) => x.id === id);
        if (a) {
          items.push({
            sourceType: 'idea_artifact',
            sourceId: a.id,
            title: editedTitles[key] ?? a.title,
            content: a.content,
            artifactType: a.artifactType ?? 'other',
          });
        }
      } else if (type === 'agent') {
        const t = agentResults.find((x) => x.id === id);
        if (t) {
          items.push({
            sourceType: 'agent_result',
            sourceId: t.id,
            title: editedTitles[key] ?? t.title,
            content: t.agentResult!,
            artifactType: 'research',
          });
        }
      } else if (type === 'comment') {
        const c = comments.find((x) => x.id === id);
        if (c) {
          items.push({
            sourceType: 'idea_comment',
            sourceId: c.id,
            title: editedTitles[key] ?? `Комментарий от ${c.author?.name ?? '—'}`,
            content: c.content,
            artifactType: 'document',
          });
        }
      }
    }
    return items;
  }

  async function handleSubmit() {
    setLoading(true);
    try {
      const selectedArtifacts = buildSelectedArtifacts();
      await onSubmit({
        decision: 'promote',
        decisionNote: decisionNote.trim() || undefined,
        projectName: projectName.trim() || undefined,
        projectPrefix: projectPrefix.trim() || undefined,
        selectedArtifacts: selectedArtifacts.length > 0 ? selectedArtifacts : undefined,
      });
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg border border-[var(--border)] bg-white shadow-xl">
        {/* Header with steps */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-3">
            {STEPS.map((stepKey, i) => (
              <div key={stepKey} className="flex items-center gap-2">
                {i > 0 && <ChevronRight className="h-3 w-3 text-[var(--muted)]" />}
                <span
                  className={cn(
                    'text-xs font-medium',
                    i === step ? 'text-[var(--accent)]' : i < step ? 'text-[var(--foreground)]' : 'text-[var(--muted)]',
                  )}
                >
                  {t(stepKey)}
                </span>
              </div>
            ))}
          </div>
          <button onClick={onClose} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {step === 0 && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">{t('ideas.projectName')}</label>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">{t('ideas.projectPrefix')}</label>
                <input
                  value={projectPrefix}
                  onChange={(e) => setProjectPrefix(e.target.value.toUpperCase())}
                  placeholder="PRJ"
                  className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--muted)]">{t('ideas.decisionNote')}</label>
                <textarea
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder={t('ideas.decisionNotePlaceholder')}
                  rows={3}
                  className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">{t('ideas.promoteSelectArtifacts')}</p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">{t('ideas.promoteSelectArtifactsDesc')}</p>
              </div>

              {totalSources > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--muted)]">
                    {t('ideas.promoteArtifactCount').replace('{count}', String(selected.size))}
                  </span>
                  <button
                    onClick={toggleAll}
                    className="text-xs text-[var(--accent)] hover:underline"
                  >
                    {selected.size === totalSources ? t('ideas.promoteDeselectAll') : t('ideas.promoteSelectAll')}
                  </button>
                </div>
              )}

              {/* Idea Artifacts */}
              {artifacts.length > 0 && (
                <Section icon={FileText} title={t('ideas.promoteIdeaArtifacts')} count={artifacts.length}>
                  {artifacts.map((a) => {
                    const key = `artifact:${a.id}`;
                    return (
                      <SourceItem
                        key={key}
                        itemKey={key}
                        title={editedTitles[key] ?? a.title}
                        content={a.content}
                        badge={a.artifactType ?? 'other'}
                        isAgent={a.authorType === 'agent'}
                        checked={selected.has(key)}
                        expanded={expandedItems.has(key)}
                        onToggle={() => toggleItem(key)}
                        onExpand={() => toggleExpanded(key)}
                        onTitleChange={(val) => setEditedTitles((prev) => ({ ...prev, [key]: val }))}
                      />
                    );
                  })}
                </Section>
              )}

              {/* Agent Results */}
              {agentResults.length > 0 && (
                <Section icon={Bot} title={t('ideas.promoteAgentResults')} count={agentResults.length}>
                  {agentResults.map((t) => {
                    const key = `agent:${t.id}`;
                    return (
                      <SourceItem
                        key={key}
                        itemKey={key}
                        title={editedTitles[key] ?? t.title}
                        content={t.agentResult!}
                        badge="research"
                        isAgent
                        checked={selected.has(key)}
                        expanded={expandedItems.has(key)}
                        onToggle={() => toggleItem(key)}
                        onExpand={() => toggleExpanded(key)}
                        onTitleChange={(val) => setEditedTitles((prev) => ({ ...prev, [key]: val }))}
                      />
                    );
                  })}
                </Section>
              )}

              {/* Comments */}
              {comments.length > 0 && (
                <Section icon={MessageSquare} title={t('ideas.promoteComments')} count={comments.length}>
                  {comments.map((c) => {
                    const key = `comment:${c.id}`;
                    const defaultTitle = `Комментарий от ${c.author?.name ?? '—'}`;
                    return (
                      <SourceItem
                        key={key}
                        itemKey={key}
                        title={editedTitles[key] ?? defaultTitle}
                        content={c.content}
                        badge="document"
                        isAgent={c.authorType === 'agent'}
                        checked={selected.has(key)}
                        expanded={expandedItems.has(key)}
                        onToggle={() => toggleItem(key)}
                        onExpand={() => toggleExpanded(key)}
                        onTitleChange={(val) => setEditedTitles((prev) => ({ ...prev, [key]: val }))}
                      />
                    );
                  })}
                </Section>
              )}

              {totalSources === 0 && (
                <div className="flex h-24 items-center justify-center text-xs text-[var(--muted)]">
                  {t('ideas.promoteNoSources')}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-4">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {projectName || ideaTitle}
                </p>
                {projectPrefix && (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {t('ideas.projectPrefix')}: {projectPrefix}
                  </p>
                )}
                {decisionNote && (
                  <p className="mt-2 text-xs text-[var(--muted)]">{decisionNote}</p>
                )}
              </div>

              <p className="text-sm text-[var(--foreground)]">
                {t('ideas.promoteConfirmSummary').replace('{count}', String(selected.size))}
              </p>

              {selected.size > 0 && (
                <div className="space-y-1">
                  {buildSelectedArtifacts().map((item) => (
                    <div
                      key={item.sourceId}
                      className="flex items-center gap-2 rounded-md border border-[var(--border)] px-3 py-2"
                    >
                      <FileText className="h-3.5 w-3.5 text-[var(--muted)]" />
                      <span className="flex-1 truncate text-sm text-[var(--foreground)]">{item.title}</span>
                      <span className="rounded bg-[var(--hover-bg)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
                        {item.artifactType}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border)] px-6 py-3">
          <div>
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {t('ideas.promoteBack')}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              {t('common.cancel')}
            </button>
            {step < 2 ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="flex items-center gap-1 rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90"
              >
                {t('ideas.promoteNext')}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-1 rounded-md bg-[#10B981] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                {loading ? t('common.createLoading') : t('ideas.promoteConfirm')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  count,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
        <Icon className="h-3.5 w-3.5" />
        {title} ({count})
      </h4>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function SourceItem({
  itemKey,
  title,
  content,
  badge,
  isAgent,
  checked,
  expanded,
  onToggle,
  onExpand,
  onTitleChange,
}: {
  itemKey: string;
  title: string;
  content: string;
  badge: string;
  isAgent: boolean;
  checked: boolean;
  expanded: boolean;
  onToggle: () => void;
  onExpand: () => void;
  onTitleChange: (val: string) => void;
}) {
  return (
    <div
      className={cn(
        'rounded-md border p-2.5 transition-colors',
        checked ? 'border-[var(--accent)] bg-blue-50/30' : 'border-[var(--border)]',
      )}
    >
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="h-3.5 w-3.5 rounded border-[var(--border)] accent-[var(--accent)]"
        />
        {checked ? (
          <input
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--foreground)] focus:outline-none"
          />
        ) : (
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--foreground)]">{title}</span>
        )}
        <span
          className={cn(
            'rounded px-1.5 py-0.5 text-[10px] font-medium',
            isAgent ? 'bg-purple-100 text-purple-700' : 'bg-[var(--hover-bg)] text-[var(--muted)]',
          )}
        >
          {badge}
        </span>
        <button
          onClick={onExpand}
          className="text-[10px] text-[var(--accent)] hover:underline"
        >
          {expanded ? '▲' : '▼'}
        </button>
      </div>
      {!expanded && (
        <p className="mt-1 line-clamp-2 pl-5.5 text-xs text-[var(--muted)] whitespace-pre-wrap">
          {content.slice(0, 200)}
        </p>
      )}
      {expanded && (
        <div className="mt-2 max-h-48 overflow-y-auto rounded border border-[var(--border)] bg-[var(--sidebar-bg)] p-2">
          <pre className="whitespace-pre-wrap text-xs text-[var(--foreground)]">{content}</pre>
        </div>
      )}
    </div>
  );
}
