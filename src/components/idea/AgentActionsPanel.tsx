'use client';

import { useState } from 'react';
import { Bot, Lightbulb, ListChecks, BarChart3, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';
import type { MessageKey } from '@/lib/i18n/messages';

interface AgentActionsPanelProps {
  ideaId: string;
  tasks: IdeaTaskData[];
  onCreateAgentTask: (data: {
    title: string;
    executorType: string;
    agentSkillId: string;
    priority: string;
  }) => Promise<unknown>;
  onTaskClick: (task: IdeaTaskData) => void;
}

interface SkillDef {
  id: string;
  titleKey: MessageKey;
  descKey: MessageKey;
  icon: typeof Lightbulb;
  color: string;
  bgColor: string;
  borderColor: string;
}

const SKILLS: SkillDef[] = [
  {
    id: 'manager.core.brainstorm',
    titleKey: 'ideas.agentRunBrainstorm',
    descKey: 'ideas.agentBrainstormDesc',
    icon: Lightbulb,
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
  },
  {
    id: 'manager.core.plan',
    titleKey: 'ideas.agentRunPlan',
    descKey: 'ideas.agentPlanDesc',
    icon: ListChecks,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
  {
    id: 'manager.core.execute',
    titleKey: 'ideas.agentRunExecute',
    descKey: 'ideas.agentExecuteDesc',
    icon: BarChart3,
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
  },
];

type AgentStatus = 'idle' | 'queued' | 'running' | 'done' | 'failed';

function getSkillStatus(tasks: IdeaTaskData[], skillId: string): { status: AgentStatus; task: IdeaTaskData | null } {
  const agentTasks = tasks
    .filter((t) => t.executorType === 'agent' && t.agentSkillId === skillId)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

  const latest = agentTasks[0] ?? null;
  if (!latest) return { status: 'idle', task: null };
  return { status: (latest.agentStatus as AgentStatus) ?? 'idle', task: latest };
}

export function AgentActionsPanel({ ideaId, tasks, onCreateAgentTask, onTaskClick }: AgentActionsPanelProps) {
  const { t } = useLocale();
  const [runningSkill, setRunningSkill] = useState<string | null>(null);

  async function handleRun(skillId: string, titleKey: MessageKey) {
    setRunningSkill(skillId);
    try {
      await onCreateAgentTask({
        title: t(titleKey),
        executorType: 'agent',
        agentSkillId: skillId,
        priority: 'medium',
      });
    } finally {
      setRunningSkill(null);
    }
  }

  return (
    <div className="border-t border-[var(--border)] pt-5">
      <div className="mb-3 flex items-center gap-1.5">
        <Bot className="h-3.5 w-3.5 text-purple-600" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          {t('ideas.agentActions')}
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {SKILLS.map((skill) => {
          const { status, task: latestTask } = getSkillStatus(tasks, skill.id);
          const isActive = status === 'queued' || status === 'running';
          const isDone = status === 'done';
          const isFailed = status === 'failed';
          const isLaunching = runningSkill === skill.id;
          const Icon = skill.icon;

          return (
            <div
              key={skill.id}
              className={cn(
                'group relative rounded-lg border p-3 transition-all',
                skill.borderColor,
                skill.bgColor,
                isActive && 'animate-pulse',
              )}
            >
              <div className="flex items-start gap-2">
                <div className={cn('mt-0.5 rounded-md p-1', skill.bgColor)}>
                  <Icon className={cn('h-4 w-4', skill.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={cn('text-sm font-medium', skill.color)}>
                      {t(skill.titleKey)}
                    </span>
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                    {isFailed && <XCircle className="h-3.5 w-3.5 text-red-500" />}
                    {isActive && <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-500" />}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
                    {t(skill.descKey)}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                {isActive ? (
                  <span className="flex items-center gap-1 text-[11px] font-medium text-purple-600">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {t('ideas.agentRunning')}
                  </span>
                ) : (
                  <button
                    onClick={() => handleRun(skill.id, skill.titleKey)}
                    disabled={isLaunching}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[11px] font-medium text-white transition-colors',
                      skill.id === 'manager.core.brainstorm' && 'bg-amber-600 hover:bg-amber-700',
                      skill.id === 'manager.core.plan' && 'bg-blue-600 hover:bg-blue-700',
                      skill.id === 'manager.core.execute' && 'bg-emerald-600 hover:bg-emerald-700',
                      'disabled:opacity-50',
                    )}
                  >
                    {isLaunching ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isDone || isFailed ? (
                      t('ideas.agentRerun')
                    ) : (
                      t('common.create')
                    )}
                  </button>
                )}

                {latestTask && (isDone || isFailed) && (
                  <button
                    onClick={() => onTaskClick(latestTask)}
                    className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    {t('ideas.agentResult')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
