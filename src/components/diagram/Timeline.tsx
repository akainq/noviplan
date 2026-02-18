'use client';

import { useState, useRef } from 'react';
import {
  startOfWeek,
  addWeeks,
  subWeeks,
  differenceInDays,
  eachWeekOfInterval,
  eachMonthOfInterval,
  eachDayOfInterval,
  startOfDay,
  format,
  isWeekend,
} from 'date-fns';
import { ru } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SprintData } from '@/components/sprint/SprintCard';
import { TimelineHeader } from './TimelineHeader';
import { TimelineBar } from './TimelineBar';

const ZOOM_LEVELS = [
  { dayWidth: 6,  visibleWeeks: 26, showDays: false, label: 'Месяцы' },
  { dayWidth: 12, visibleWeeks: 18, showDays: false, label: 'Недели' },
  { dayWidth: 24, visibleWeeks: 14, showDays: false, label: 'Обзор' },
  { dayWidth: 40, visibleWeeks: 12, showDays: false, label: 'Стандарт' },
  { dayWidth: 60, visibleWeeks: 8,  showDays: true,  label: 'Дни' },
] as const;

const DEFAULT_ZOOM = 3; // "Стандарт"
const ROW_HEIGHT = 44;
const HEADER_HEIGHT = 56;

interface TimelineProps {
  sprints: SprintData[];
}

export function Timeline({ sprints }: TimelineProps) {
  const [viewAnchor, setViewAnchor] = useState<Date>(() => subWeeks(new Date(), 1));
  const [zoomIndex, setZoomIndex] = useState(DEFAULT_ZOOM);
  const scrollRef = useRef<HTMLDivElement>(null);

  const zoom = ZOOM_LEVELS[zoomIndex];
  const dayWidth = zoom.dayWidth;
  const visibleWeeks = zoom.visibleWeeks;

  const rangeStart = startOfWeek(viewAnchor, { weekStartsOn: 1 });
  const rangeEnd = addWeeks(rangeStart, visibleWeeks);
  const totalWidth = visibleWeeks * 7 * dayWidth;

  const weeks = eachWeekOfInterval({ start: rangeStart, end: rangeEnd }, { weekStartsOn: 1 });
  const months = eachMonthOfInterval({ start: rangeStart, end: rangeEnd });

  const today = startOfDay(new Date());
  const todayX = differenceInDays(today, rangeStart) * dayWidth;
  const todayVisible = todayX >= 0 && todayX <= totalWidth;

  const scheduledSprints = sprints
    .filter((s) => s.startDate && s.endDate)
    .sort((a, b) => new Date(a.startDate!).getTime() - new Date(b.startDate!).getTime());

  const unscheduledSprints = sprints.filter((s) => !s.startDate || !s.endDate);

  function dateToX(date: Date): number {
    return differenceInDays(date, rangeStart) * dayWidth;
  }

  function getBarStyle(sprint: SprintData): { left: number; width: number } | null {
    if (!sprint.startDate || !sprint.endDate) return null;
    const start = new Date(sprint.startDate);
    const end = new Date(sprint.endDate);
    const left = dateToX(start);
    const width = Math.max((differenceInDays(end, start) + 1) * dayWidth, dayWidth);
    return { left, width };
  }

  function goToToday() {
    setViewAnchor(subWeeks(new Date(), 1));
  }

  function shift(w: number) {
    setViewAnchor((prev) => addWeeks(prev, w));
  }

  function zoomIn() {
    setZoomIndex((prev) => Math.min(prev + 1, ZOOM_LEVELS.length - 1));
  }

  function zoomOut() {
    setZoomIndex((prev) => Math.max(prev - 1, 0));
  }

  if (sprints.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
        Спринтов пока нет
      </div>
    );
  }

  const scheduledRowsHeight = scheduledSprints.length * ROW_HEIGHT;
  const unscheduledHeaderHeight = unscheduledSprints.length > 0 ? 28 : 0;
  const unscheduledRowsHeight = unscheduledSprints.length * ROW_HEIGHT;
  const contentHeight = HEADER_HEIGHT + scheduledRowsHeight + unscheduledHeaderHeight + unscheduledRowsHeight;

  // Дни для отрисовки фона при showDays
  const days = zoom.showDays ? eachDayOfInterval({ start: rangeStart, end: rangeEnd }) : [];

  return (
    <div className="flex h-full flex-col">
      {/* Навигация */}
      <div className="mb-3 flex items-center gap-2">
        <button
          onClick={goToToday}
          className="rounded-md border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--hover-bg)] transition-colors"
        >
          Сегодня
        </button>
        <button
          onClick={() => shift(-4)}
          className="rounded-md border border-[var(--border)] p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => shift(4)}
          className="rounded-md border border-[var(--border)] p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="text-sm text-[var(--muted)] capitalize">
          {format(rangeStart, 'LLLL yyyy', { locale: ru })}
        </span>

        {/* Масштаб */}
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={zoomOut}
            disabled={zoomIndex === 0}
            className="rounded-md border border-[var(--border)] p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Уменьшить масштаб"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[70px] text-center text-xs text-[var(--muted)]">
            {zoom.label}
          </span>
          <button
            onClick={zoomIn}
            disabled={zoomIndex === ZOOM_LEVELS.length - 1}
            className="rounded-md border border-[var(--border)] p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="Увеличить масштаб"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Timeline */}
      <div className="flex flex-1 overflow-hidden rounded-lg border border-[var(--border)]">
        {/* Левая колонка — имена спринтов */}
        <div className="w-[200px] flex-shrink-0 border-r border-[var(--border)] bg-[var(--sidebar-bg)] overflow-y-auto">
          <div
            className="flex items-end border-b border-[var(--border)] px-3 pb-2"
            style={{ height: HEADER_HEIGHT }}
          >
            <span className="text-xs font-medium text-[var(--muted)]">Спринт</span>
          </div>

          {scheduledSprints.map((sprint) => (
            <div
              key={sprint.id}
              className="flex items-center gap-2 border-b border-[var(--border)] px-3"
              style={{ height: ROW_HEIGHT }}
            >
              <div
                className={cn(
                  'h-2 w-2 flex-shrink-0 rounded-full',
                  sprint.status === 'active' && 'bg-[#527CCA]',
                  sprint.status === 'planning' && 'bg-[#91918e]',
                  sprint.status === 'completed' && 'bg-[#4D7C55]',
                )}
              />
              <span className="truncate text-sm text-[var(--foreground)]">{sprint.name}</span>
            </div>
          ))}

          {unscheduledSprints.length > 0 && (
            <>
              <div
                className="flex items-center px-3 text-xs text-[var(--muted)] bg-[var(--hover-bg)] border-b border-[var(--border)]"
                style={{ height: 28 }}
              >
                Без дат
              </div>
              {unscheduledSprints.map((sprint) => (
                <div
                  key={sprint.id}
                  className="flex items-center gap-2 border-b border-[var(--border)] px-3"
                  style={{ height: ROW_HEIGHT }}
                >
                  <div
                    className={cn(
                      'h-2 w-2 flex-shrink-0 rounded-full',
                      sprint.status === 'active' && 'bg-[#527CCA]',
                      sprint.status === 'planning' && 'bg-[#91918e]',
                      sprint.status === 'completed' && 'bg-[#4D7C55]',
                    )}
                  />
                  <span className="truncate text-sm text-[var(--muted)]">{sprint.name}</span>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Правая колонка — сетка + бары */}
        <div className="flex-1 overflow-x-auto overflow-y-auto" ref={scrollRef}>
          <div className="relative" style={{ width: totalWidth, minHeight: contentHeight }}>
            <TimelineHeader
              weeks={weeks}
              months={months}
              rangeStart={rangeStart}
              rangeEnd={rangeEnd}
              dayWidth={dayWidth}
              headerHeight={HEADER_HEIGHT}
              showDays={zoom.showDays}
              today={today}
            />

            {/* Фон сетки */}
            {zoom.showDays
              ? // Детальный вид — подсветка выходных и дневные разделители
                days.map((day, i) => (
                  <div
                    key={i}
                    className={cn(
                      'absolute border-r border-[var(--border)]/40',
                      isWeekend(day) ? 'bg-[#fafaf9]' : 'bg-white',
                    )}
                    style={{
                      left: i * dayWidth,
                      width: dayWidth,
                      top: HEADER_HEIGHT,
                      bottom: 0,
                    }}
                  />
                ))
              : // Компактный вид — чередование недель
                weeks.map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'absolute border-r border-[var(--border)]',
                      i % 2 === 0 ? 'bg-white' : 'bg-[#fafaf9]',
                    )}
                    style={{
                      left: i * 7 * dayWidth,
                      width: 7 * dayWidth,
                      top: HEADER_HEIGHT,
                      bottom: 0,
                    }}
                  />
                ))}

            {/* Горизонтальные разделители строк */}
            {scheduledSprints.map((_, i) => (
              <div
                key={i}
                className="absolute left-0 right-0 border-b border-[var(--border)]"
                style={{ top: HEADER_HEIGHT + (i + 1) * ROW_HEIGHT }}
              />
            ))}

            {unscheduledSprints.length > 0 && (
              <>
                <div
                  className="absolute left-0 right-0 border-b border-[var(--border)] bg-[var(--hover-bg)]"
                  style={{
                    top: HEADER_HEIGHT + scheduledRowsHeight,
                    height: 28,
                  }}
                />
                {unscheduledSprints.map((_, i) => (
                  <div
                    key={`u-${i}`}
                    className="absolute left-0 right-0 border-b border-[var(--border)]"
                    style={{
                      top: HEADER_HEIGHT + scheduledRowsHeight + unscheduledHeaderHeight + (i + 1) * ROW_HEIGHT,
                    }}
                  />
                ))}
              </>
            )}

            {/* Бары спринтов */}
            {scheduledSprints.map((sprint, i) => {
              const bar = getBarStyle(sprint);
              if (!bar) return null;
              return (
                <TimelineBar
                  key={sprint.id}
                  sprint={sprint}
                  left={bar.left}
                  width={bar.width}
                  top={HEADER_HEIGHT + i * ROW_HEIGHT}
                  height={ROW_HEIGHT}
                />
              );
            })}

            {/* Маркер "Сегодня" */}
            {todayVisible && (
              <div
                className="absolute top-0 w-0.5 bg-red-500 z-20 pointer-events-none"
                style={{ left: todayX, height: contentHeight }}
              >
                <div className="absolute -top-0 -left-[5px] h-3 w-3 rounded-full bg-red-500" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
