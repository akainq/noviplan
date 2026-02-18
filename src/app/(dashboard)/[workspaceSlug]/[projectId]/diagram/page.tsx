'use client';

import { useParams } from 'next/navigation';
import { useSprints } from '@/hooks/useSprints';
import { Timeline } from '@/components/diagram/Timeline';

export default function DiagramPage() {
  const { projectId } = useParams<{ workspaceSlug: string; projectId: string }>();
  const { sprints, loading } = useSprints(projectId);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Диаграмма</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Временная шкала спринтов</p>
      </div>

      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex h-40 items-center justify-center text-sm text-[var(--muted)]">
            Загрузка...
          </div>
        ) : (
          <Timeline sprints={sprints} />
        )}
      </div>
    </div>
  );
}
