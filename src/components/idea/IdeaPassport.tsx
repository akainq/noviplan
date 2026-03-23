'use client';

import { useState } from 'react';
import { Flag, User, Hash, Target } from 'lucide-react';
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
    <div>
      <input
        value={editTitle}
        onChange={(e) => setEditTitle(e.target.value)}
        onBlur={() => { if (editTitle !== idea.title) onUpdate({ title: editTitle }); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
        className="w-full border-none text-xl font-bold text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none"
        placeholder={t('ideas.title')}
      />

      <div className="mt-5 space-y-0">
        <PropertyRow icon={Hash} label={t('ideas.status')}>
          <select
            value={idea.status ?? 'draft'}
            onChange={(e) => onUpdate({ status: e.target.value })}
            className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
          >
            <option value="draft">{t('ideas.statusDraft')}</option>
            <option value="evaluating">{t('ideas.statusEvaluating')}</option>
            <option value="researching">{t('ideas.statusResearching')}</option>
            <option value="decided">{t('ideas.statusDecided')}</option>
          </select>
        </PropertyRow>

        <PropertyRow icon={Flag} label={t('ideas.priority')}>
          <select
            value={idea.priority ?? 'medium'}
            onChange={(e) => onUpdate({ priority: e.target.value })}
            className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] focus:outline-none"
          >
            <option value="low">{t('priority.low')}</option>
            <option value="medium">{t('priority.medium')}</option>
            <option value="high">{t('priority.high')}</option>
            <option value="urgent">{t('priority.urgent')}</option>
          </select>
        </PropertyRow>

        <PropertyRow icon={User} label={t('ideas.author')}>
          {idea.author ? (
            <div className="flex items-center gap-1.5">
              <Avatar name={idea.author.name} avatarUrl={idea.author.avatarUrl} size="sm" />
              <span className="text-sm text-[var(--foreground)]">{idea.author.name}</span>
            </div>
          ) : (
            <span className="text-sm text-[var(--muted)]">—</span>
          )}
        </PropertyRow>

        <PropertyRow icon={Target} label={t('ideas.goal')}>
          <textarea
            value={editGoal}
            onChange={(e) => setEditGoal(e.target.value)}
            onBlur={() => { if (editGoal !== (idea.goalText ?? '')) onUpdate({ goalText: editGoal || null }); }}
            placeholder={t('ideas.goalPlaceholder')}
            rows={2}
            className="w-full rounded-md border-none bg-transparent py-1 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none resize-none"
          />
        </PropertyRow>
      </div>

      <div className="mt-6">
        <textarea
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          onBlur={() => { if (editDescription !== (idea.description ?? '')) onUpdate({ description: editDescription || null }); }}
          placeholder={t('ideas.description')}
          rows={4}
          className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none resize-none"
        />
      </div>
    </div>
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
