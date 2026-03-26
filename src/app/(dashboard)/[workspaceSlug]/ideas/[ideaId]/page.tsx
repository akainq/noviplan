'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Rocket, Ban, PauseCircle, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { IdeaPassport } from '@/components/idea/IdeaPassport';
import { AgentActionsPanel } from '@/components/idea/AgentActionsPanel';
import { IdeaTaskBoard } from '@/components/idea/IdeaTaskBoard';
import { IdeaArtifactList } from '@/components/idea/IdeaArtifactList';
import { IdeaComments } from '@/components/idea/IdeaComments';
import { ValidationPanel } from '@/components/idea/ValidationPanel';
import { IdeaTabBar, type IdeaTabItem } from '@/components/idea/IdeaTabBar';
import { CreateIdeaTaskModal } from '@/components/idea/CreateIdeaTaskModal';
import { CreateArtifactModal } from '@/components/idea/CreateArtifactModal';
import { DecideModal } from '@/components/idea/DecideModal';
import { PromoteWizard } from '@/components/idea/PromoteWizard';
import { IdeaTaskModal } from '@/components/idea/IdeaTaskModal';
import { useIdeaTasks } from '@/hooks/useIdeaTasks';
import { useIdeaArtifacts } from '@/hooks/useIdeaArtifacts';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { IdeaData } from '@/hooks/useIdeas';
import { IdeaArtifactModal } from '@/components/idea/IdeaArtifactModal';

type IdeaTabId = 'overview' | 'validation' | 'tasks' | 'artifacts' | 'comments';

export default function IdeaDetailPage() {
  const { t } = useLocale();
  const { workspaceSlug, ideaId } = useParams<{ workspaceSlug: string; ideaId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [idea, setIdea] = useState<IdeaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createArtifactOpen, setCreateArtifactOpen] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [activeArtifactId, setActiveArtifactId] = useState<string | null>(null);
  const [commentsCount, setCommentsCount] = useState(0);
  const [validationNeedsAttention, setValidationNeedsAttention] = useState(false);
  const [promoteWizardOpen, setPromoteWizardOpen] = useState(false);
  const [decideModal, setDecideModal] = useState<{ open: boolean; decision: 'promote' | 'reject' | 'pause' }>({
    open: false,
    decision: 'promote',
  });

  const { tasks, fetchTasks, createTask, updateTask, moveTask } = useIdeaTasks({ ideaId });
  const { artifacts, fetchArtifacts, createArtifact, updateArtifact } = useIdeaArtifacts({ ideaId });
  const activeTask = tasks.find((task) => task.id === activeTaskId) ?? null;
  const activeArtifact = artifacts.find((artifact) => artifact.id === activeArtifactId) ?? null;
  const tabs = useMemo<IdeaTabItem[]>(
    () => [
      { id: 'overview', label: t('ideas.tabOverview') },
      { id: 'validation', label: t('ideas.tabValidation'), pulse: validationNeedsAttention },
      { id: 'tasks', label: t('ideas.tasks'), count: tasks.length },
      { id: 'artifacts', label: t('ideas.artifacts'), count: artifacts.length },
      { id: 'comments', label: t('ideas.comments'), count: commentsCount },
    ],
    [artifacts.length, commentsCount, t, tasks.length, validationNeedsAttention],
  );

  const activeTab: IdeaTabId = (() => {
    const tab = searchParams.get('tab');
    if (
      tab === 'overview' ||
      tab === 'validation' ||
      tab === 'tasks' ||
      tab === 'artifacts' ||
      tab === 'comments'
    ) {
      return tab;
    }
    return 'overview';
  })();

  const setTabWithUrl = useCallback(
    (nextTab: IdeaTabId) => {
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.set('tab', nextTab);
      router.replace(`/${workspaceSlug}/ideas/${ideaId}?${nextParams.toString()}`);
    },
    [ideaId, router, searchParams, workspaceSlug],
  );

  const prevHadRunning = useRef(false);
  useEffect(() => {
    const hasRunning = tasks.some(
      (t) => t.executorType === 'agent' && (t.agentStatus === 'queued' || t.agentStatus === 'running'),
    );
    if (prevHadRunning.current && !hasRunning) {
      fetchArtifacts();
    }
    prevHadRunning.current = hasRunning;
  }, [tasks, fetchArtifacts]);

  const fetchIdea = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}`);
      if (res.ok) {
        setIdea(await res.json());
      }
    } catch {}
    setLoading(false);
  }, [ideaId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchIdea();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchIdea]);

  const fetchCommentsCount = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}/comments`);
      if (!res.ok) return;
      const comments = (await res.json()) as unknown[];
      setCommentsCount(comments.length);
    } catch {}
  }, [ideaId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCommentsCount();
    }, 0);
    const interval = setInterval(fetchCommentsCount, 8000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [fetchCommentsCount]);

  const fetchValidationAttention = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}/validate`);
      if (!res.ok) return;
      const data = (await res.json()) as { steps?: Array<{ status?: string | null }> };
      const needsAttention = (data.steps ?? []).some(
        (step) =>
          step.status === 'awaiting_human' ||
          step.status === 'rejected' ||
          step.status === 'escalated',
      );
      setValidationNeedsAttention(needsAttention);
    } catch {}
  }, [ideaId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchValidationAttention();
    }, 0);
    const interval = setInterval(fetchValidationAttention, 6000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [fetchValidationAttention]);

  async function handleUpdate(data: Record<string, unknown>) {
    const res = await fetch(`/api/ideas/${ideaId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setIdea((prev) => (prev ? { ...prev, ...updated } : prev));
    }
  }

  async function handleDecide(data: { decision: string; decisionNote?: string; projectName?: string; projectPrefix?: string }) {
    const res = await fetch(`/api/ideas/${ideaId}/decide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const result = await res.json();
      setIdea((prev) => (prev ? { ...prev, ...result.idea } : prev));
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted)]">{t('common.loading')}</div>;
  }

  if (!idea) {
    return <div className="py-12 text-center text-[var(--muted)]">Not found</div>;
  }

  const canDecide = idea.status !== 'promoted' && idea.status !== 'rejected' && idea.status !== 'paused';
  const canPromote = idea.status === 'decided';
  const isPromoted = idea.status === 'promoted';

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={() => router.push(`/${workspaceSlug}/ideas`)}
          className="flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('ideas.title')}
        </button>

        <div className="flex items-center gap-2">
          {canPromote && (
            <button
              onClick={() => setPromoteWizardOpen(true)}
              className="flex items-center gap-1.5 rounded-md bg-[#10B981] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
            >
              <Rocket className="h-3.5 w-3.5" />
              {t('ideas.promote')}
            </button>
          )}
          {canDecide && (
            <>
              <button
                onClick={() => setDecideModal({ open: true, decision: 'reject' })}
                className="flex items-center gap-1.5 rounded-md border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
              >
                <Ban className="h-3.5 w-3.5" />
                {t('ideas.reject')}
              </button>
              <button
                onClick={() => setDecideModal({ open: true, decision: 'pause' })}
                className="flex items-center gap-1.5 rounded-md border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                {t('ideas.pause')}
              </button>
            </>
          )}
        </div>
      </div>

      {isPromoted && idea.promotedProjectId && (
        <div className="mb-4 flex items-center gap-2 rounded-md bg-[#10B981]/10 px-3 py-2 text-sm text-[#10B981]">
          <Rocket className="h-4 w-4" />
          {t('ideas.promotedToProject')}
          <Link
            href={`/${workspaceSlug}/${idea.promotedProjectId}/board`}
            className="ml-1 flex items-center gap-1 font-medium underline"
          >
            {t('sidebar.board')} <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      )}

      {idea.decisionNote && (idea.status === 'rejected' || idea.status === 'paused' || idea.status === 'promoted') && (
        <div className="mb-4 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-2">
          <span className="text-xs font-medium text-[var(--muted)]">{t('ideas.decisionNote')}:</span>
          <p className="mt-1 text-sm text-[var(--foreground)]">{idea.decisionNote}</p>
        </div>
      )}

      <div className="space-y-5">
        <IdeaPassport idea={idea} onUpdate={handleUpdate} />

        <IdeaTabBar
          tabs={tabs}
          activeTab={activeTab}
          onChange={(tabId) => {
            if (
              tabId === 'overview' ||
              tabId === 'validation' ||
              tabId === 'tasks' ||
              tabId === 'artifacts' ||
              tabId === 'comments'
            ) {
              setTabWithUrl(tabId);
            }
          }}
        />

        <div className="transition-opacity duration-200">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <AgentActionsPanel
                ideaId={ideaId}
                tasks={tasks}
                onCreateAgentTask={createTask}
                onTaskClick={(task) => setActiveTaskId(task.id)}
              />
            </div>
          )}

          {activeTab === 'validation' && <ValidationPanel ideaId={ideaId} />}

          {activeTab === 'tasks' && (
            <IdeaTaskBoard
              tasks={tasks}
              onTaskMove={moveTask}
              onTaskClick={(task) => setActiveTaskId(task.id)}
              onAddTask={() => setCreateTaskOpen(true)}
            />
          )}

          {activeTab === 'artifacts' && (
            <IdeaArtifactList
              artifacts={artifacts}
              onAddArtifact={() => setCreateArtifactOpen(true)}
              onArtifactClick={(artifact) => setActiveArtifactId(artifact.id)}
            />
          )}

          {activeTab === 'comments' && <IdeaComments ideaId={ideaId} />}
        </div>
      </div>

      <CreateIdeaTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        onSubmit={createTask}
      />

      <CreateArtifactModal
        open={createArtifactOpen}
        onClose={() => setCreateArtifactOpen(false)}
        onSubmit={createArtifact}
      />

      <DecideModal
        open={decideModal.open}
        decision={decideModal.decision}
        ideaTitle={idea.title}
        onClose={() => setDecideModal({ ...decideModal, open: false })}
        onSubmit={handleDecide}
      />

      <PromoteWizard
        open={promoteWizardOpen}
        ideaId={ideaId}
        ideaTitle={idea.title}
        artifacts={artifacts}
        tasks={tasks}
        onClose={() => setPromoteWizardOpen(false)}
        onSubmit={handleDecide}
      />

      <IdeaTaskModal
        ideaId={ideaId}
        task={activeTask}
        open={!!activeTask}
        onClose={() => setActiveTaskId(null)}
        onUpdate={updateTask}
        onRefreshTask={() => { fetchTasks(); fetchArtifacts(); }}
      />

      <IdeaArtifactModal
        ideaId={ideaId}
        artifact={activeArtifact}
        open={!!activeArtifact}
        onClose={() => setActiveArtifactId(null)}
        onUpdate={updateArtifact}
        tasks={tasks}
        onRevisionRequested={() => { fetchTasks(); fetchArtifacts(); }}
      />
    </div>
  );
}
