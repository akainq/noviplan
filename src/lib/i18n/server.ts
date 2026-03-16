import { cookies, headers } from 'next/headers';
import { normalizeLocale, LOCALE_COOKIE_NAME, t as translate } from './shared';
import type { Locale, MessageKey } from './messages';

function localeFromAcceptLanguage(value: string | null): Locale {
  if (!value) return 'ru';
  return value.toLowerCase().includes('en') ? 'en' : 'ru';
}

export async function getRequestLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const cookieLocale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  if (cookieStore.has(LOCALE_COOKIE_NAME)) {
    return cookieLocale;
  }

  const requestHeaders = await headers();
  return localeFromAcceptLanguage(requestHeaders.get('accept-language'));
}

export async function getServerT() {
  const locale = await getRequestLocale();
  return {
    locale,
    t: (key: MessageKey, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
  };
}
