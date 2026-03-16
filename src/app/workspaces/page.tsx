'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, ArrowRight } from 'lucide-react';
import { slugify } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { localizeApiError } from '@/lib/i18n/shared';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

interface Workspace {
  id: string;
  name: string;
  slug: string;
  role: string;
}

export default function WorkspacesPage() {
  const router = useRouter();
  const { t, locale } = useLocale();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => r.json())
      .then(setWorkspaces)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug: slug || slugify(name) }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(localizeApiError(data.error, locale));
        return;
      }

      const ws = await res.json();
      router.push(`/${ws.slug}`);
    } catch {
      setError(localizeApiError('Ошибка создания', locale));
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-[var(--muted)]">{t('workspaces.loading')}</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="absolute right-4 top-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold text-[var(--foreground)]">{t('workspaces.title')}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t('workspaces.subtitle')}</p>

        <div className="mt-6 space-y-2">
          {workspaces.map((ws) => (
            <button
              key={ws.id}
              onClick={() => router.push(`/${ws.slug}`)}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-left transition-colors hover:shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-bold text-white">
                  {ws.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-medium text-[var(--foreground)]">{ws.name}</div>
                  <div className="text-xs text-[var(--muted)]">/{ws.slug}</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
            </button>
          ))}
        </div>

        {!creating ? (
          <button
            onClick={() => setCreating(true)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] py-3 text-sm text-[var(--muted)] transition-colors hover:shadow-sm hover:text-[var(--foreground)]"
          >
            <Plus className="h-4 w-4" />
            {t('workspaces.createWorkspace')}
          </button>
        ) : (
          <form onSubmit={handleCreate} className="mt-4 space-y-3 rounded-xl border border-[var(--border)] bg-white p-4">
            {error && (
              <div className="rounded-lg bg-[#FFE2DD] px-3 py-2 text-sm text-[#C4554D]">{error}</div>
            )}
            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">{t('workspaces.name')}</label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(slugify(e.target.value));
                }}
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                placeholder={t('workspaces.namePlaceholder')}
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-[var(--muted)]">Slug</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                placeholder="my-team"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {t('common.create')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
