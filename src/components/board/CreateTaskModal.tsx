'use client';

import { useState } from 'react';
import { X, User, Bot } from 'lucide-react';
import { ESTIMATE_UNITS, type EstimateUnit } from '@/lib/estimate';
import { TiptapEditor } from '@/components/editor/TiptapEditor';
import { SkillPicker } from '@/components/common/SkillPicker';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    assigneeId?: string;
    estimateValue?: number;
    estimateUnit?: string;
    executorType?: string;
    agentSkillId?: string;
  }) => void;
  members?: { id: string; name: string }[];
}

export function CreateTaskModal({ open, onClose, onSubmit, members = [] }: CreateTaskModalProps) {
  const { t } = useLocale();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [estimateValue, setEstimateValue] = useState('');
  const [estimateUnit, setEstimateUnit] = useState<EstimateUnit>('hours');
  const [executorType, setExecutorType] = useState<'human' | 'agent'>('human');
  const [agentSkillId, setAgentSkillId] = useState('manager.core.brainstorm');

  const isAgent = executorType === 'agent';

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAgent && !title.trim()) return;

    const finalTitle = isAgent && !title.trim() ? agentSkillId : title.trim();

    onSubmit({
      title: finalTitle,
      description: description.trim() || undefined,
      priority,
      assigneeId: !isAgent && assigneeId ? assigneeId : undefined,
      estimateValue: !isAgent && estimateValue ? parseFloat(estimateValue) : undefined,
      estimateUnit: !isAgent && estimateValue ? estimateUnit : undefined,
      executorType,
      ...(isAgent ? { agentSkillId } : {}),
    });

    setTitle('');
    setDescription('');
    setPriority('medium');
    setAssigneeId('');
    setEstimateValue('');
    setEstimateUnit('hours');
    setExecutorType('human');
    setAgentSkillId('manager.core.brainstorm');
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 pt-24">
      <div className="relative w-full max-w-md rounded-lg border border-[var(--border)] bg-white shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 rounded-md p-1 text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)]"
        >
          <X className="h-5 w-5" />
        </button>

        <form onSubmit={handleSubmit} className="p-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">Новая задача</h2>

          <div className="mt-3 flex gap-1">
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
              {t('tasks.executorHuman')}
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
              {t('tasks.executorAgent')}
            </button>
          </div>

          {isAgent && (
            <div className="mt-3">
              <SkillPicker value={agentSkillId} onChange={setAgentSkillId} />
            </div>
          )}

          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">Название</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                placeholder="Что нужно сделать?"
                autoFocus
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">Описание</label>
              <TiptapEditor
                content={description}
                onChange={setDescription}
                placeholder="Подробности..."
                minimal={false}
              />
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="mb-1 block text-sm text-[var(--muted)]">Приоритет</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as typeof priority)}
                  className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="low">Низкий</option>
                  <option value="medium">Средний</option>
                  <option value="high">Высокий</option>
                  <option value="urgent">Срочный</option>
                </select>
              </div>

              {members.length > 0 && (
                <div className="flex-1">
                  <label className="mb-1 block text-sm text-[var(--muted)]">Исполнитель</label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="">Не назначен</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="mb-1 block text-sm text-[var(--muted)]">Оценка</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={estimateValue}
                  onChange={(e) => setEstimateValue(e.target.value)}
                  className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  placeholder="—"
                />
              </div>
              <div className="flex-1">
                <label className="mb-1 block text-sm text-[var(--muted)]">Единица</label>
                <select
                  value={estimateUnit}
                  onChange={(e) => setEstimateUnit(e.target.value as EstimateUnit)}
                  className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {ESTIMATE_UNITS.map((u) => (
                    <option key={u.value} value={u.value}>{u.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-sm text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!isAgent && !title.trim()}
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:opacity-40"
            >
              Создать
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
