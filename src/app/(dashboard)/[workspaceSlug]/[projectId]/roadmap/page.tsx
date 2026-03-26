'use client';

import { useParams } from 'next/navigation';
import { useProjectRoadmap } from '@/hooks/useProjectRoadmap';

export default function ProjectRoadmapPage() {
  const { projectId } = useParams<{ workspaceSlug: string; projectId: string }>();
  const { roadmap, loading, refresh } = useProjectRoadmap(projectId);

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted)]">Загрузка roadmap...</div>;
  }

  if (!roadmap || roadmap.status === 'generating') {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-[var(--border)] bg-white p-6">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Roadmap генерируется</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Собираем сигналы из артефактов валидации и строим первую версию фаз.
        </p>
      </div>
    );
  }

  if (roadmap.status === 'failed') {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-[#f2c6c6] bg-[#fff5f5] p-6">
        <h2 className="text-lg font-semibold text-[#b42318]">Roadmap не удалось сгенерировать</h2>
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
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="rounded-xl border border-[var(--border)] bg-white p-5">
        <h2 className="text-xl font-semibold text-[var(--foreground)]">Roadmap v0 (автогенерация)</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          На основе артефактов валидации. Проверьте фазы, milestones и блокеры перед утверждением.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {content.phases.map((phase) => (
          <section key={phase.id} className="rounded-xl border border-[var(--border)] bg-white p-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">{phase.title}</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">{phase.objective}</p>
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--foreground)]">
              {phase.items.map((item, idx) => (
                <li key={`${phase.id}-${idx}`} className="flex gap-2">
                  <span className="mt-1 text-[var(--muted)]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-[var(--border)] pt-3 text-sm font-medium text-[var(--foreground)]">
              {phase.milestone}
            </p>
          </section>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-[var(--border)] bg-white p-4">
          <h3 className="text-base font-semibold text-[var(--foreground)]">Blockers и риски</h3>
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

        <section className="rounded-xl border border-[var(--border)] bg-white p-4">
          <h3 className="text-base font-semibold text-[var(--foreground)]">Assumptions</h3>
          {content.assumptions.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">Ключевые артефакты были найдены.</p>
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
    </div>
  );
}
