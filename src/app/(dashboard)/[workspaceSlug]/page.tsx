'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Plus, FolderOpen } from 'lucide-react';

export default function WorkspaceOverviewPage() {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [prefix, setPrefix] = useState('');
  const [prefixTouched, setPrefixTouched] = useState(false);
  const [workspaceId, setWorkspaceId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    // Fetch workspace ID first, then projects
    fetch(`/api/workspaces`)
      .then((r) => r.json())
      .then((wss: { id: string; slug: string }[]) => {
        const ws = wss.find((w) => w.slug === workspaceSlug);
        if (ws) {
          setWorkspaceId(ws.id);
          return fetch(`/api/projects/${ws.id}`).catch(() => null);
        }
      })
      .catch(() => {});
  }, [workspaceSlug]);

  // Fetch projects separately using workspace context from layout
  useEffect(() => {
    if (!workspaceId) return;
    // Projects are loaded from layout sidebar, but we can also refetch
  }, [workspaceId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !workspaceId) return;
    setError('');

    try {
      const finalPrefix = prefix.toUpperCase() || undefined;
      const res = await fetch(`/api/projects?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description: description || undefined, prefix: finalPrefix }),
      });

      if (res.ok) {
        const project = await res.json();
        router.push(`/${workspaceSlug}/${project.id}/board`);
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? 'Ошибка при создании проекта');
      }
    } catch {
      setError('Ошибка сети');
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)]">Обзор</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Управляйте проектами вашей команды</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Новый проект
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="mt-6 rounded-xl border border-[var(--border)] bg-white p-4">
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!prefixTouched) {
                    const auto = e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
                    setPrefix(auto);
                  }
                }}
                placeholder="Название проекта"
                className="flex-1 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                autoFocus
              />
              <input
                value={prefix}
                onChange={(e) => {
                  setPrefixTouched(true);
                  setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, 10));
                  setError('');
                }}
                placeholder="KEY"
                className="w-24 rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-center text-sm font-mono font-medium text-[var(--accent)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              Префикс используется в ID задач (например {prefix || 'PRJ'}-1). Оставьте пустым для авто-генерации.
            </p>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Описание (опционально)"
              rows={2}
              className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          {error && (
            <p className="mt-2 text-sm text-[#C4554D]">{error}</p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { setCreating(false); setName(''); setDescription(''); setPrefix(''); setPrefixTouched(false); setError(''); }}
              className="rounded-lg px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              Создать
            </button>
          </div>
        </form>
      )}

      <div className="mt-6">
        <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
          <div className="text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-[var(--muted)]" />
            <p className="mt-2">Выберите проект из бокового меню или создайте новый</p>
          </div>
        </div>
      </div>
    </div>
  );
}
