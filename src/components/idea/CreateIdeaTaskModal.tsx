'use client';

import { useState } from 'react';
import { X, Bot, User } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import { SkillPicker } from '@/components/common/SkillPicker';

interface CreateIdeaTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; description?: string; executorType?: string; agentSkillId?: string; priority?: string }) => void;
}

export function CreateIdeaTaskModal({ open, onClose, onSubmit }: CreateIdeaTaskModalProps) {
  const { t } = useLocale();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [executorType, setExecutorType] = useState<'human' | 'agent'>('human');
  const [agentSkillId, setAgentSkillId] = useState('manager.core.brainstorm');
  const [priority, setPriority] = useState('medium');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const isAgent = executorType === 'agent';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const finalTitle = isAgent && !title.trim()
      ? agentSkillId
      : title.trim();
    if (!finalTitle) return;
    setLoading(true);
    try {
      await onSubmit({
        title: finalTitle,
        description: description.trim() || undefined,
        executorType,
        ...(isAgent ? { agentSkillId } : {}),
        priority,
      });
      setTitle('');
      setDescription('');
      setExecutorType('human');
      setAgentSkillId('manager.core.brainstorm');
      setPriority('medium');
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-white shadow-xl">
        <div className="flex items-center justify-between px-6 pt-5">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">{t('ideas.newTask')}</h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 px-6 pt-4">
          <button
            type="button"
            onClick={() => setExecutorType('human')}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              !isAgent
                ? 'bg-[var(--foreground)] text-white'
                : 'bg-[var(--hover-bg)] text-[var(--muted)] hover:text-[var(--foreground)]',
            )}
          >
            <User className="h-3.5 w-3.5" />
            {t('ideas.executorHuman')}
          </button>
          <button
            type="button"
            onClick={() => setExecutorType('agent')}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              isAgent
                ? 'bg-purple-600 text-white'
                : 'bg-[var(--hover-bg)] text-[var(--muted)] hover:text-[var(--foreground)]',
            )}
          >
            <Bot className="h-3.5 w-3.5" />
            {t('ideas.executorAgent')}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 pb-5">
          {isAgent && (
            <div className="mt-4">
              <SkillPicker value={agentSkillId} onChange={setAgentSkillId} />
            </div>
          )}

          <div className={cn('space-y-3', isAgent ? 'mt-3' : 'mt-4')}>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('ideas.tasks')}
              autoFocus={!isAgent}
              className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />

            {isAgent && (
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--foreground)]">{t('ideas.agentPrompt')}</span>
                  <span className="text-[10px] text-[var(--muted)]">({t('priority.low')})</span>
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('ideas.agentPromptPlaceholder')}
                  rows={3}
                  className="w-full rounded-md border border-purple-200 bg-purple-50/30 px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-purple-400 focus:outline-none"
                />
                <p className="mt-1 text-[10px] leading-relaxed text-[var(--muted)]">
                  {t('ideas.agentPromptHint')}
                </p>
              </div>
            )}

            {!isAgent && (
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('ideas.description')}
                rows={3}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            )}

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="low">{t('priority.low')}</option>
              <option value="medium">{t('priority.medium')}</option>
              <option value="high">{t('priority.high')}</option>
              <option value="urgent">{t('priority.urgent')}</option>
            </select>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={(!isAgent && !title.trim()) || loading}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40',
                isAgent ? 'bg-purple-600' : 'bg-[var(--accent)]',
              )}
            >
              {loading ? t('common.createLoading') : t('common.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
