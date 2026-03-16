import { messages, type Locale, type MessageKey } from './messages';

export const LOCALE_COOKIE_NAME = 'neoplanner-locale';

export function normalizeLocale(input: string | null | undefined): Locale {
  return input === 'en' ? 'en' : 'ru';
}

export function t(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const template = messages[locale][key] ?? messages.ru[key] ?? key;
  if (!vars) return template;
  return Object.entries(vars).reduce((acc, [name, value]) => {
    return acc.replaceAll(`{${name}}`, String(value));
  }, template);
}

const API_ERROR_TRANSLATIONS: Record<string, string> = {
  'Произошла ошибка': 'Unexpected error',
  'Ошибка регистрации': 'Registration failed',
  'Ошибка создания': 'Creation failed',
  'Некорректные данные': 'Invalid data',
  'Пользователь с таким email уже существует': 'A user with this email already exists',
  'Workspace с таким slug уже существует': 'Workspace with this slug already exists',
  'Не авторизован': 'Unauthorized',
  'Нет доступа': 'Access denied',
  'Внутренняя ошибка сервера': 'Internal server error',
};

export function localizeApiError(message: string, locale: Locale): string {
  if (locale === 'ru') return message;

  return API_ERROR_TRANSLATIONS[message] ?? message;
}
