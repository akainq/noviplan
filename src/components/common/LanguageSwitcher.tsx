'use client';

import { useRouter } from 'next/navigation';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { Locale } from '@/lib/i18n/messages';

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { locale, setLocale, t } = useLocale();

  return (
    <label className="inline-flex items-center gap-2 text-xs text-[var(--muted)]">
      {!compact && <span>Language</span>}
      <select
        value={locale}
        onChange={(event) => {
          setLocale(event.target.value as Locale);
          router.refresh();
        }}
        className="rounded-md border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
      >
        <option value="ru">{t('locale.ru')}</option>
        <option value="en">{t('locale.en')}</option>
      </select>
    </label>
  );
}
