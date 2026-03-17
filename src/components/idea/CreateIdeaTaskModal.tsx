'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';

interface CreateIdeaTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { title: string; description?: string; executorType?: string; agentSkillId?: string; priority?: string }) => void;
}

export function CreateIdeaTaskModal({ open, onClose, onSubmit }: CreateIdeaTaskModalProps) {
  const { t } = useLocale();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [executorType, setExecutorType] = useState('human');
  const [agentSkillId, setAgentSkillId] = useState('manager.core.brainstorm');
  const [priority, setPriority] = useState('medium');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        executorType,
        ...(executorType === 'agent' ? { agentSkillId } : {}),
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
      <div className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">{t('ideas.newTask')}</h3>
          <button onClick={onClose} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('ideas.tasks')}
            autoFocus
            className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('ideas.description')}
            rows={3}
            className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="flex gap-3">
            <select
              value={executorType}
              onChange={(e) => setExecutorType(e.target.value)}
              className="flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="human">{t('ideas.executorHuman')}</option>
              <option value="agent">{t('ideas.executorAgent')}</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="low">{t('priority.low')}</option>
              <option value="medium">{t('priority.medium')}</option>
              <option value="high">{t('priority.high')}</option>
              <option value="urgent">{t('priority.urgent')}</option>
            </select>
          </div>

          {executorType === 'agent' && (
            <div>
              <div className="mb-1 text-xs text-[var(--muted)]">{t('ideas.agentSkill')}</div>
              <select
                value={agentSkillId}
                onChange={(e) => setAgentSkillId(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="manager.core.brainstorm">{t('ideas.agentSkillBrainstorm')}</option>
                <option value="manager.core.plan">{t('ideas.agentSkillPlan')}</option>
                <option value="manager.core.execute">{t('ideas.agentSkillExecute')}</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={!title.trim() || loading}
              className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              {loading ? t('common.createLoading') : t('common.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
