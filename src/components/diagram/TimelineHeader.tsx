'use client';

import { differenceInDays, endOfMonth, format, min, max, eachDayOfInterval, isWeekend, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface TimelineHeaderProps {
  weeks: Date[];
  months: Date[];
  rangeStart: Date;
  rangeEnd: Date;
  dayWidth: number;
  headerHeight: number;
  showDays: boolean;
  today: Date;
}

export function TimelineHeader({ weeks, months, rangeStart, rangeEnd, dayWidth, headerHeight, showDays, today }: TimelineHeaderProps) {
  const monthRowHeight = 24;
  const secondRowHeight = headerHeight - monthRowHeight;

  return (
    <div
      className="sticky top-0 z-10 border-b border-[var(--border)] bg-white"
      style={{ height: headerHeight }}
    >
      {/* Месяцы */}
      <div className="relative border-b border-[var(--border)]" style={{ height: monthRowHeight }}>
        {months.map((month) => {
          const monthStart = max([month, rangeStart]);
          const monthEnd = min([endOfMonth(month), rangeEnd]);
          const left = differenceInDays(monthStart, rangeStart) * dayWidth;
          const width = (differenceInDays(monthEnd, monthStart) + 1) * dayWidth;

          return (
            <div
              key={month.toISOString()}
              className="absolute flex items-center px-2 text-xs font-medium text-[var(--foreground)] capitalize border-r border-[var(--border)]"
              style={{ left, width, height: monthRowHeight }}
            >
              {format(month, 'LLLL yyyy', { locale: ru })}
            </div>
          );
        })}
      </div>

      {/* Второй ряд: дни или недели */}
      <div className="relative" style={{ height: secondRowHeight }}>
        {showDays ? (
          // Детальный вид — каждый день
          eachDayOfInterval({ start: rangeStart, end: rangeEnd }).map((day, i) => {
            const isToday = isSameDay(day, today);
            const weekend = isWeekend(day);

            return (
              <div
                key={i}
                className={cn(
                  'absolute flex flex-col items-center justify-center border-r border-[var(--border)]',
                  isToday && 'bg-red-50',
                  weekend && !isToday && 'bg-[#fafaf9]',
                )}
                style={{ left: i * dayWidth, width: dayWidth, height: secondRowHeight }}
              >
                <span className={cn(
                  'text-[10px] leading-none',
                  isToday ? 'text-red-500 font-semibold' : weekend ? 'text-[var(--muted)] opacity-60' : 'text-[var(--muted)]',
                )}>
                  {format(day, 'EEEEEE', { locale: ru })}
                </span>
                <span className={cn(
                  'text-[11px] leading-none mt-0.5',
                  isToday ? 'text-red-500 font-semibold' : 'text-[var(--foreground)]',
                )}>
                  {format(day, 'd')}
                </span>
              </div>
            );
          })
        ) : (
          // Компактный вид — недели
          weeks.map((week, i) => (
            <div
              key={i}
              className="absolute flex items-center justify-center text-[11px] text-[var(--muted)] border-r border-[var(--border)]"
              style={{ left: i * 7 * dayWidth, width: 7 * dayWidth, height: secondRowHeight }}
            >
              {format(week, 'd MMM', { locale: ru })}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
