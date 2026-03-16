import type { Locale } from '@/lib/i18n/messages';

/**
 * Compute current tracked seconds including live timer.
 */
export function computeTrackedSeconds(
  trackedSeconds: number,
  isTimerRunning: boolean,
  timerStartedAt: Date | string | null,
): number {
  if (!isTimerRunning || !timerStartedAt) return trackedSeconds;
  const started = typeof timerStartedAt === 'string' ? new Date(timerStartedAt) : timerStartedAt;
  const elapsed = Math.floor((Date.now() - started.getTime()) / 1000);
  return trackedSeconds + Math.max(0, elapsed);
}

/**
 * Format seconds to human readable string.
 */
export function formatTrackedTime(totalSeconds: number, locale: Locale = 'ru'): string {
  if (totalSeconds <= 0) return locale === 'en' ? '0m' : '0м';

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (locale === 'en') {
    if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h`;
    return `${minutes}m`;
  }

  if (hours > 0 && minutes > 0) return `${hours}ч ${minutes}м`;
  if (hours > 0) return `${hours}ч`;
  return `${minutes}м`;
}
