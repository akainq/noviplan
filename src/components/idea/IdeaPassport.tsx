'use client';

import { useState } from 'react';
import { Flag, User, Hash, Target, AlignLeft } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { IdeaData } from '@/hooks/useIdeas';
import type { MessageKey } from '@/lib/i18n/messages';

const STATUS_LABELS: Record<string, MessageKey> = {
  draft: 'ideas.statusDraft',
  evaluating: 'ideas.statusEvaluating',
  researching: 'ideas.statusResearching',
  decided: 'ideas.statusDecided',
  promoted: 'ideas.statusPromoted',
  rejected: 'ideas.statusRejected',
  paused: 'ideas.statusPaused',
};

interface IdeaPassportProps {
  idea: IdeaData;
  onUpdate: (data: Record<string, unknown>) => void;
}

export function IdeaPassport({ idea, onUpdate }: IdeaPassportProps) {
  const { t } = useLocale();
  const [editTitle, setEditTitle] = useState(idea.title);
  const [editDescription, setEditDescription] = useState(idea.description ?? '');
  const [editGoal, setEditGoal] = useState(idea.goalText ?? '');

  return (
    <div className="space-y-4">
      <input
        value={editTitle}
        onChange={(e) => setEditTitle(e.target.value)}
        onBlur={() => { if (editTitle !== idea.title) onUpdate({ title: editTitle }); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
        className="w-full border-none text-xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
        placeholder={t('ideas.title')}
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--sidebar-bg)] pl-2 pr-2">
          <Hash className="h-3 w-3 text-[var(--muted)]" />
          <select
            value={idea.status ?? 'draft'}
            onChange={(e) => onUpdate({ status: e.target.value })}
            className="rounded-full border-none bg-transparent py-1 text-xs font-medium text-[var(--foreground)] focus:outline-none"
            aria-label={t('ideas.status')}
          >
            <option value="draft">{t(STATUS_LABELS.draft)}</option>
            <option value="evaluating">{t(STATUS_LABELS.evaluating)}</option>
            <option value="researching">{t(STATUS_LABELS.researching)}</option>
            <option value="decided">{t(STATUS_LABELS.decided)}</option>
          </select>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--sidebar-bg)] pl-2 pr-2">
          <Flag className="h-3 w-3 text-[var(--muted)]" />
          <select
            value={idea.priority ?? 'medium'}
            onChange={(e) => onUpdate({ priority: e.target.value })}
            className="rounded-full border-none bg-transparent py-1 text-xs font-medium text-[var(--foreground)] focus:outline-none"
            aria-label={t('ideas.priority')}
          >
            <option value="low">{t('priority.low')}</option>
            <option value="medium">{t('priority.medium')}</option>
            <option value="high">{t('priority.high')}</option>
            <option value="urgent">{t('priority.urgent')}</option>
          </select>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--sidebar-bg)] px-2 py-1">
          <User className="h-3 w-3 text-[var(--muted)]" />
          {idea.author ? (
            <>
              <Avatar name={idea.author.name} avatarUrl={idea.author.avatarUrl} size="sm" />
              <span className="text-xs text-[var(--foreground)]">{idea.author.name}</span>
            </>
          ) : (
            <span className="text-xs text-[var(--muted)]">—</span>
          )}
        </div>
      </div>

      <div className="rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          <Target className="h-3.5 w-3.5" />
          {t('ideas.goal')}
        </div>
        <textarea
          value={editGoal}
          onChange={(e) => setEditGoal(e.target.value)}
          onBlur={() => { if (editGoal !== (idea.goalText ?? '')) onUpdate({ goalText: editGoal || null }); }}
          placeholder={t('ideas.goalPlaceholder')}
          rows={2}
          className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none resize-none"
        />
      </div>

      <div className="rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          <AlignLeft className="h-3.5 w-3.5" />
          {t('ideas.description')}
        </div>
        <textarea
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          onBlur={() => { if (editDescription !== (idea.description ?? '')) onUpdate({ description: editDescription || null }); }}
          placeholder={t('ideas.description')}
          rows={4}
          className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none resize-none"
        />
      </div>
    </div>
  );
}
