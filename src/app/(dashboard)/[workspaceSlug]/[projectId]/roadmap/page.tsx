'use client';

import { useParams } from 'next/navigation';
import { useProjectRoadmap } from '@/hooks/useProjectRoadmap';
import type { RoadmapSignalMap } from '@/lib/roadmaps';
import { AlertTriangle, CheckCircle2, Loader2, Sparkles, Target } from 'lucide-react';

const SIGNAL_META: Array<{
  key: keyof RoadmapSignalMap;
  title: string;
  subtitle: string;
  mapping: string;
}> = [
  {
    key: 'segment_persona',
    title: 'Персона',
    subtitle: 'Сегменты, боли, каналы',
    mapping: 'Персона -> первый сегмент и канал запуска',
  },
  {
    key: 'tam_sam_som',
    title: 'TAM / SAM / SOM',
    subtitle: 'Объем, динамика, CAGR',
    mapping: 'SOM -> реалистичный горизонт milestones',
  },
  {
    key: 'competitors',
    title: 'Конкуренты',
    subtitle: 'Матрица, пустые ниши',
    mapping: 'Ниши -> фичи фазы 1, догоняющие -> фазы 2-3',
  },
  {
    key: 'unit_economics',
    title: 'Юнит-экономика',
    subtitle: 'CAC, LTV, P&L',
    mapping: 'Юнит-эк. -> KPI milestones по фазам',
  },
  {
    key: 'demand_signals',
    title: 'Demand signals',
    subtitle: 'Тренды, ключи, каналы',
    mapping: 'Demand -> marketing-track и приоритеты',
  },
  {
    key: 'barriers_risks',
    title: 'Риски и барьеры',
    subtitle: 'Регуляторика, митигация',
    mapping: 'Риски -> блокеры и зависимости до launch',
  },
];

function VerdictBadge({ verdict }: { verdict?: 'ACCEPT' | 'REVISE' | 'REJECT' }) {
  if (!verdict) {
    return (
      <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--muted)]">
        no-review
      </span>
    );
  }

  const map = {
    ACCEPT: 'bg-[#e8f8ef] text-[#157347] border-[#b5e4c7]',
    REVISE: 'bg-[#fff7e6] text-[#9a6700] border-[#f2d18b]',
    REJECT: 'bg-[#fff1f1] text-[#b42318] border-[#efc1bf]',
  } as const;

  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${map[verdict]}`}>
      {verdict}
    </span>
  );
}

export default function ProjectRoadmapPage() {
  const { projectId } = useParams<{ workspaceSlug: string; projectId: string }>();
  const { roadmap, loading, refresh } = useProjectRoadmap(projectId);

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center gap-2 text-sm text-[var(--muted)]">
        <Loader2 className="h-4 w-4 animate-spin" />
        Загрузка roadmap...
      </div>
    );
  }

  if (!roadmap || roadmap.status === 'generating') {
    return (
      <div className="mx-auto max-w-5xl rounded-2xl border border-[var(--border)] bg-white p-6">
        <div className="flex items-center gap-2 text-[var(--foreground)]">
          <Sparkles className="h-5 w-5 text-[var(--accent)]" />
          <h2 className="text-lg font-semibold">Roadmap v0 генерируется</h2>
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Система собирает артефакты из пайплайна валидации и строит первые фазы: MVP {'->'} PMF {'->'} Scale.
        </p>
        <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--sidebar-bg)] p-4 text-sm text-[var(--muted)]">
          Это асинхронный процесс: можно обновить страницу через несколько секунд и увидеть готовую версию.
        </div>
      </div>
    );
  }

  if (roadmap.status === 'failed') {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-[#f2c6c6] bg-[#fff5f5] p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[#b42318]">
          <AlertTriangle className="h-5 w-5" />
          Roadmap не удалось сгенерировать
        </h2>
        <p className="mt-2 text-sm text-[#912018]">{roadmap.error ?? 'Неизвестная ошибка генерации'}</p>
        <button
          onClick={() => void refresh()}
          className="mt-4 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          Обновить
        </button>
      </div>
    );
  }

  const content = roadmap.contentJson;
  if (!content) {
    return <div className="py-12 text-center text-[var(--muted)]">Roadmap пока пуст.</div>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[var(--foreground)]">Roadmap v0 (автогенерация)</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              1 проект = 1 roadmap. Первая версия собирается из validation-артефактов идеи.
            </p>
          </div>
          <span className="rounded-full border border-[#b5e4c7] bg-[#e8f8ef] px-3 py-1 text-xs font-medium text-[#157347]">
            status: ready
          </span>
        </div>
        <p className="mt-3 text-xs text-[var(--muted)]">
          Сгенерировано: {new Date(content.generatedAt).toLocaleString('ru-RU')}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border)] bg-white p-4">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Принятые артефакты</h3>
          <div className="mt-3 space-y-2">
            {SIGNAL_META.map((meta) => {
              const signal = content.signals[meta.key];
              return (
                <div key={meta.key} className="rounded-lg border border-[var(--border)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--foreground)]">{meta.title}</p>
                    <VerdictBadge verdict={signal?.reviewVerdict} />
                  </div>
                  <p className="text-xs text-[var(--muted)]">{meta.subtitle}</p>
                  <p className="mt-1 text-xs text-[var(--foreground)]">
                    {signal?.summary || 'Нет структурированного сигнала, используется fallback.'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-white p-4">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Roadmap generator</h3>
          <div className="mt-3 space-y-2">
            {SIGNAL_META.map((meta) => (
              <div key={`${meta.key}-mapping`} className="rounded-lg border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-2 text-sm text-[var(--foreground)]">
                {meta.mapping}
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--muted)]">
            Агентская генерация {'->'} человек ревьюит v0 {'->'} roadmap живет в проекте как v1+.
          </div>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {content.phases.map((phase) => (
          <section key={phase.id} className="rounded-2xl border border-[var(--border)] bg-white p-4">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[var(--foreground)]">
              <Target className="h-4 w-4 text-[var(--accent)]" />
              {phase.title}
            </h3>
            <p className="mt-1 text-sm text-[var(--muted)]">{phase.objective}</p>
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--foreground)]">
              {phase.items.map((item, idx) => (
                <li key={`${phase.id}-${idx}`} className="flex gap-2">
                  <span className="mt-1 text-[var(--muted)]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-2 text-sm font-medium text-[var(--foreground)]">
              {phase.milestone}
            </div>
          </section>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border)] bg-white p-4">
          <h3 className="text-base font-semibold text-[var(--foreground)]">Blockers и риски перед launch</h3>
          {content.blockers.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">Явные блокеры не выявлены.</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--foreground)]">
              {content.blockers.map((blocker, idx) => (
                <li key={`blocker-${idx}`} className="flex gap-2">
                  <span className="mt-1 text-[var(--muted)]">•</span>
                  <span>{blocker}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-white p-4">
          <h3 className="text-base font-semibold text-[var(--foreground)]">Assumptions</h3>
          {content.assumptions.length === 0 ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-[#157347]">
              <CheckCircle2 className="h-4 w-4" />
              Ключевые артефакты найдены, fallback допущения не понадобились.
            </p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--foreground)]">
              {content.assumptions.map((item, idx) => (
                <li key={`assumption-${idx}`} className="flex gap-2">
                  <span className="mt-1 text-[var(--muted)]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4">
        <h3 className="text-base font-semibold text-[var(--foreground)]">Сигналы и пояснения</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {SIGNAL_META.map((meta) => {
            const signal = content.signals[meta.key];
            return (
              <div key={`${meta.key}-details`} className="rounded-lg border border-[var(--border)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[var(--foreground)]">{meta.title}</p>
                  <VerdictBadge verdict={signal?.reviewVerdict} />
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {signal?.summary || 'Сигнал отсутствует в последнем validation run'}
                </p>
                {signal?.reviewIssues && signal.reviewIssues.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-[#9a6700]">
                    {signal.reviewIssues.map((issue, idx) => (
                      <li key={`${meta.key}-issue-${idx}`}>- {issue}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
