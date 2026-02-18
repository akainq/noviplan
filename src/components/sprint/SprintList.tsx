'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { SprintCard, type SprintData } from './SprintCard';

interface SprintListProps {
  sprints: SprintData[];
  onCreateSprint: (data: { name: string; goal?: string; startDate?: string; endDate?: string }) => void;
  onEditSprint: (sprint: SprintData) => void;
  onDeleteSprint: (sprintId: string) => void;
}

export function SprintList({ sprints, onCreateSprint, onEditSprint, onDeleteSprint }: SprintListProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    onCreateSprint({
      name: name.trim(),
      goal: goal.trim() || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });

    setName('');
    setGoal('');
    setStartDate('');
    setEndDate('');
    setCreating(false);
  }

  const activeSprints = sprints.filter((s) => s.status === 'active');
  const planningSprints = sprints.filter((s) => s.status === 'planning');
  const completedSprints = sprints.filter((s) => s.status === 'completed');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Спринты</h2>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Новый спринт
        </button>
      </div>

      {creating && (
        <form onSubmit={handleSubmit} className="rounded-md border border-[var(--border)] bg-white p-4">
          <div className="space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Название спринта"
              className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              autoFocus
            />
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Цель спринта (опционально)"
              className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="mb-1 block text-xs text-[var(--muted)]">Начало</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="flex-1">
                <label className="mb-1 block text-xs text-[var(--muted)]">Конец</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-md px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              Создать
            </button>
          </div>
        </form>
      )}

      {activeSprints.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[var(--muted)]">Активные</h3>
          <div className="space-y-1.5">
            {activeSprints.map((s) => (
              <SprintCard key={s.id} sprint={s} onEdit={() => onEditSprint(s)} onDelete={() => onDeleteSprint(s.id)} />
            ))}
          </div>
        </section>
      )}

      {planningSprints.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[var(--muted)]">Планирование</h3>
          <div className="space-y-1.5">
            {planningSprints.map((s) => (
              <SprintCard key={s.id} sprint={s} onEdit={() => onEditSprint(s)} onDelete={() => onDeleteSprint(s.id)} />
            ))}
          </div>
        </section>
      )}

      {completedSprints.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[var(--muted)]">Завершённые</h3>
          <div className="space-y-1.5">
            {completedSprints.map((s) => (
              <SprintCard key={s.id} sprint={s} onEdit={() => onEditSprint(s)} onDelete={() => onDeleteSprint(s.id)} />
            ))}
          </div>
        </section>
      )}

      {sprints.length === 0 && !creating && (
        <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
          Спринтов пока нет. Создайте первый!
        </div>
      )}
    </div>
  );
}
