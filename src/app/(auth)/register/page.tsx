'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { localizeApiError } from '@/lib/i18n/shared';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

export default function RegisterPage() {
  const router = useRouter();
  const { t, locale } = useLocale();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(localizeApiError(data.error || 'Ошибка регистрации', locale));
        return;
      }

      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.ok) {
        router.push('/workspaces');
        router.refresh();
      }
    } catch {
      setError(localizeApiError('Произошла ошибка', locale));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="absolute right-4 top-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Lean PM</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{t('auth.register.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {error && (
            <div className="rounded-md bg-[#FFE2DD] px-4 py-2 text-sm text-[#C4554D]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm text-[var(--muted)]">{t('auth.register.name')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-md border border-[var(--border)] px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              placeholder={t('auth.register.namePlaceholder')}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-[var(--muted)]">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-md border border-[var(--border)] px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              placeholder="email@example.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-[var(--muted)]">{t('auth.register.password')}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-md border border-[var(--border)] px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              placeholder={t('auth.register.passwordPlaceholder')}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[var(--accent)] py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90 disabled:opacity-50"
          >
            {loading ? t('auth.register.submitLoading') : t('auth.register.submit')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          {t('auth.register.hasAccount')}{' '}
          <Link href="/login" className="text-[var(--accent)] hover:underline">
            {t('auth.register.login')}
          </Link>
        </p>
      </div>
    </div>
  );
}
