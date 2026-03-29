'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { IdeaBoard } from '@/components/idea/IdeaBoard';
import { CreateIdeaModal } from '@/components/idea/CreateIdeaModal';
import { useIdeas } from '@/hooks/useIdeas';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { IdeaData } from '@/hooks/useIdeas';

export default function IdeasPage() {
  const { t } = useLocale();
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const router = useRouter();

  const [workspaceId, setWorkspaceId] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => r.json())
      .then((wss: { id: string; slug: string }[]) => {
        const ws = wss.find((w) => w.slug === workspaceSlug);
        if (ws) setWorkspaceId(ws.id);
      })
      .catch(() => {});
  }, [workspaceSlug]);

  const { ideas, loading, createIdea, moveIdea } = useIdeas({
    workspaceId,
  });

  function handleIdeaClick(idea: IdeaData) {
    router.push(`/${workspaceSlug}/ideas/${idea.id}`);
  }

  async function handleCreateIdea(data: { title: string; description?: string; goalText?: string; priority?: string }) {
    await createIdea(data);
  }

  if (!workspaceId) {
    return <div className="py-12 text-center text-[var(--muted)]">{t('common.loading')}</div>;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">{t('ideas.title')}</h2>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          {t('ideas.newIdea')}
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-[var(--muted)]">{t('common.loading')}</div>
      ) : (
        <div className="flex-1 overflow-hidden">
          <IdeaBoard
            ideas={ideas}
            onIdeaMove={moveIdea}
            onIdeaClick={handleIdeaClick}
            onAddIdea={() => setCreateOpen(true)}
          />
        </div>
      )}

      <CreateIdeaModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateIdea}
      />
    </div>
  );
}
