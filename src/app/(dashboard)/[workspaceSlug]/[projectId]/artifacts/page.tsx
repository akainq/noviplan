'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useProjectArtifacts } from '@/hooks/useProjectArtifacts';
import { ProjectArtifactList } from '@/components/project/ProjectArtifactList';
import { ProjectArtifactModal } from '@/components/project/ProjectArtifactModal';
import { CreateProjectArtifactModal } from '@/components/project/CreateProjectArtifactModal';
import { useLocale } from '@/components/i18n/LocaleProvider';

export default function ProjectArtifactsPage() {
  const { t } = useLocale();
  const { projectId } = useParams<{ workspaceSlug: string; projectId: string }>();

  const { artifacts, loading, createArtifact, updateArtifact, deleteArtifact } = useProjectArtifacts({ projectId });

  const [createOpen, setCreateOpen] = useState(false);
  const [activeArtifactId, setActiveArtifactId] = useState<string | null>(null);
  const activeArtifact = artifacts.find((a) => a.id === activeArtifactId) ?? null;

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted)]">{t('common.loading')}</div>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <ProjectArtifactList
        artifacts={artifacts}
        onAddArtifact={() => setCreateOpen(true)}
        onArtifactClick={(artifact) => setActiveArtifactId(artifact.id)}
      />

      <CreateProjectArtifactModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={createArtifact}
      />

      <ProjectArtifactModal
        artifact={activeArtifact}
        open={!!activeArtifact}
        onClose={() => setActiveArtifactId(null)}
        onUpdate={updateArtifact}
        onDelete={deleteArtifact}
      />
    </div>
  );
}
