'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { KeyRound, Plus, Trash2 } from 'lucide-react';

type WorkspaceItem = {
  id: string;
  slug: string;
  role: 'owner' | 'member';
};

type EnvVarItem = {
  id: string;
  key: string;
  valueMasked: string;
  createdAt: string;
  updatedAt: string;
};

export default function WorkspaceEnvSettingsPage() {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const [workspaceId, setWorkspaceId] = useState('');
  const [isOwner, setIsOwner] = useState(false);
  const [items, setItems] = useState<EnvVarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [keyName, setKeyName] = useState('');
  const [value, setValue] = useState('');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/workspaces');
        if (!res.ok) return;
        const workspaces = (await res.json()) as WorkspaceItem[];
        const ws = workspaces.find((item) => item.slug === workspaceSlug);
        if (!ws || cancelled) return;
        setWorkspaceId(ws.id);
        setIsOwner(ws.role === 'owner');
      } catch {
        // ignore
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [workspaceSlug]);

  const loadEnvVars = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/env`);
      if (!res.ok) {
        setError('Не удалось загрузить ENV ключи');
        return;
      }
      const data = (await res.json()) as EnvVarItem[];
      setItems(data);
    } catch {
      setError('Не удалось загрузить ENV ключи');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    void loadEnvVars();
  }, [loadEnvVars]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!workspaceId || !keyName.trim() || !value.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/env`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: keyName.trim().toUpperCase(),
          value: value.trim(),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'Не удалось сохранить ключ');
        return;
      }
      setKeyName('');
      setValue('');
      await loadEnvVars();
    } catch {
      setError('Не удалось сохранить ключ');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(key: string) {
    if (!confirm(`Удалить ключ ${key}?`)) return;
    setError('');
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/env?key=${encodeURIComponent(key)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? 'Не удалось удалить ключ');
        return;
      }
      await loadEnvVars();
    } catch {
      setError('Не удалось удалить ключ');
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-lg font-semibold text-[var(--foreground)]">ENV ключи воркспейса</h1>
      <p className="mt-1 text-xs text-[var(--muted)]">
        Эти значения доступны агентам как переменные окружения при выполнении инструментов.
      </p>

      {!isOwner && (
        <div className="mt-4 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-2 text-xs text-[var(--muted)]">
          У вас доступ только на просмотр. Изменять ключи может только владелец workspace.
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-md bg-[#FFE2DD] px-3 py-2 text-xs text-[#C4554D]">
          {error}
        </div>
      )}

      <div className="mt-4 rounded-lg border border-[var(--border)] bg-white">
        <div className="border-b border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--muted)]">
          Текущие ключи
        </div>
        {loading ? (
          <div className="px-4 py-6 text-sm text-[var(--muted)]">Загрузка...</div>
        ) : items.length === 0 ? (
          <div className="px-4 py-6 text-sm text-[var(--muted)]">Пока нет сохраненных ключей</div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                <KeyRound className="h-4 w-4 text-[var(--muted)]" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-[var(--foreground)]">{item.key}</div>
                  <div className="text-xs text-[var(--muted)]">{item.valueMasked}</div>
                </div>
                {isOwner && (
                  <button
                    onClick={() => handleDelete(item.key)}
                    className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[#C4554D]"
                    title="Удалить ключ"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isOwner && (
        <form
          onSubmit={handleSave}
          className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--sidebar-bg)] p-4"
        >
          <div className="text-xs font-medium text-[var(--muted)]">Добавить или обновить ключ</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <input
              value={keyName}
              onChange={(e) => setKeyName(e.target.value.toUpperCase())}
              placeholder="OPENAI_API_KEY"
              className="rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Значение ключа"
              type="password"
              className="rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving || !keyName.trim() || !value.trim()}
            className="mt-3 inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Сохранение...' : 'Сохранить ключ'}
          </button>
        </form>
      )}
    </div>
  );
}
