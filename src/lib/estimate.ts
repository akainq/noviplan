import type { Locale } from '@/lib/i18n/messages';
export type EstimateUnit = 'hours' | 'days' | 'weeks' | 'months' | 'story_points';

export const ESTIMATE_UNITS: { value: EstimateUnit; label: string; short: string }[] = [
  { value: 'hours', label: 'Часы', short: 'ч' },
  { value: 'days', label: 'Дни', short: 'дн' },
  { value: 'weeks', label: 'Недели', short: 'нед' },
  { value: 'months', label: 'Месяцы', short: 'мес' },
  { value: 'story_points', label: 'Story Points', short: 'SP' },
];

const ESTIMATE_SHORT_EN: Record<EstimateUnit, string> = {
  hours: 'h',
  days: 'd',
  weeks: 'w',
  months: 'mo',
  story_points: 'SP',
};

export function formatEstimate(
  value: number | string | null | undefined,
  unit: EstimateUnit | null | undefined,
  locale: Locale = 'ru',
): string {
  if (!value || !unit) return '';
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '';
  const u = ESTIMATE_UNITS.find((u) => u.value === unit);
  if (locale === 'en') {
    return `${num}${ESTIMATE_SHORT_EN[unit]}`;
  }
  return `${num}${u?.short ?? ''}`;
}

export function sumEstimates(
  tasks: { estimateValue?: string | number | null; estimateUnit?: EstimateUnit | null }[],
): Record<EstimateUnit, number> {
  const sums: Record<EstimateUnit, number> = {
    hours: 0,
    days: 0,
    weeks: 0,
    months: 0,
    story_points: 0,
  };

  for (const t of tasks) {
    if (t.estimateValue && t.estimateUnit) {
      const val = typeof t.estimateValue === 'string' ? parseFloat(t.estimateValue) : t.estimateValue;
      if (!isNaN(val)) {
        sums[t.estimateUnit] += val;
      }
    }
  }

  return sums;
}

export function formatSums(sums: Record<EstimateUnit, number>): string {
  const parts: string[] = [];
  for (const u of ESTIMATE_UNITS) {
    if (sums[u.value] > 0) {
      parts.push(`${sums[u.value]}${u.short}`);
    }
  }
  return parts.join(' · ') || '—';
}
