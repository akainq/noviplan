'use client';

import { useState, useEffect, useMemo } from 'react';
import { Bot, Lightbulb, ListChecks, BarChart3, Loader2, CheckCircle2, XCircle, ChevronDown, Send, Plus } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { cn } from '@/lib/utils';
import { SkillPicker } from '@/components/common/SkillPicker';
import type { IdeaTaskData } from '@/hooks/useIdeaTasks';
import type { MessageKey } from '@/lib/i18n/messages';

interface AgentActionsPanelProps {
  ideaId: string;
  tasks: IdeaTaskData[];
  onCreateAgentTask: (data: {
    title: string;
    description?: string;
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
  btnClass: string;
}

const CORE_SKILLS: SkillDef[] = [
  {
    id: 'manager.core.brainstorm',
    titleKey: 'ideas.agentRunBrainstorm',
    descKey: 'ideas.agentBrainstormDesc',
    icon: Lightbulb,
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    btnClass: 'bg-amber-600 hover:bg-amber-700',
  },
  {
    id: 'manager.core.plan',
    titleKey: 'ideas.agentRunPlan',
    descKey: 'ideas.agentPlanDesc',
    icon: ListChecks,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    btnClass: 'bg-blue-600 hover:bg-blue-700',
  },
  {
    id: 'manager.core.execute',
    titleKey: 'ideas.agentRunExecute',
    descKey: 'ideas.agentExecuteDesc',
    icon: BarChart3,
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700',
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
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<Record<string, string>>({});
  const [runningSkill, setRunningSkill] = useState<string | null>(null);
  const [showMarketingPicker, setShowMarketingPicker] = useState(false);
  const [marketingSkillId, setMarketingSkillId] = useState('marketing.copywriting');
  const [marketingPrompt, setMarketingPrompt] = useState('');

  function toggleExpand(skillId: string) {
    setExpandedSkill((prev) => (prev === skillId ? null : skillId));
  }

  function setPrompt(skillId: string, value: string) {
    setPrompts((prev) => ({ ...prev, [skillId]: value }));
  }

  async function handleRun(skillId: string, titleKey: MessageKey) {
    setRunningSkill(skillId);
    try {
      const prompt = prompts[skillId]?.trim();
      await onCreateAgentTask({
        title: t(titleKey),
        ...(prompt ? { description: prompt } : {}),
        executorType: 'agent',
        agentSkillId: skillId,
        priority: 'medium',
      });
      setPrompts((prev) => ({ ...prev, [skillId]: '' }));
      setExpandedSkill(null);
    } finally {
      setRunningSkill(null);
    }
  }

  async function handleMarketingRun() {
    setRunningSkill(marketingSkillId);
    try {
      await onCreateAgentTask({
        title: marketingSkillId,
        ...(marketingPrompt.trim() ? { description: marketingPrompt.trim() } : {}),
        executorType: 'agent',
        agentSkillId: marketingSkillId,
        priority: 'medium',
      });
      setMarketingPrompt('');
      setShowMarketingPicker(false);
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

      <div className="space-y-2">
        {CORE_SKILLS.map((skill) => {
          const { status, task: latestTask } = getSkillStatus(tasks, skill.id);
          const isActive = status === 'queued' || status === 'running';
          const isDone = status === 'done';
          const isFailed = status === 'failed';
          const isLaunching = runningSkill === skill.id;
          const isExpanded = expandedSkill === skill.id;
          const Icon = skill.icon;
          const prompt = prompts[skill.id] ?? '';

          return (
            <div
              key={skill.id}
              className={cn(
                'rounded-lg border transition-all overflow-hidden',
                skill.borderColor,
                skill.bgColor,
                isActive && 'animate-pulse',
              )}
            >
              <div className="flex items-center gap-2 px-3 py-2.5">
                <div className={cn('rounded-md p-1', skill.bgColor)}>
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
                  <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                    {t(skill.descKey)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {latestTask && (isDone || isFailed) && (
                    <button
                      onClick={() => onTaskClick(latestTask)}
                      className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                    >
                      {t('ideas.agentResult')}
                    </button>
                  )}

                  {isActive ? (
                    <span className="flex items-center gap-1 rounded-md bg-white/60 px-2 py-1 text-[11px] font-medium text-purple-600">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {t('ideas.agentRunning')}
                    </span>
                  ) : (
                    <button
                      onClick={() => toggleExpand(skill.id)}
                      disabled={isLaunching}
                      className={cn(
                        'flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium text-white transition-colors disabled:opacity-50',
                        skill.btnClass,
                      )}
                    >
                      {isDone || isFailed ? t('ideas.agentRerun') : t('ideas.agentLaunch')}
                      <ChevronDown className={cn('h-3 w-3 transition-transform', isExpanded && 'rotate-180')} />
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && !isActive && (
                <div className="border-t border-white/50 px-3 pb-3 pt-2">
                  <label className="mb-1 block text-[10px] font-medium text-[var(--foreground)]">
                    {t('ideas.agentPrompt')}
                  </label>
                  <div className="flex gap-2">
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(skill.id, e.target.value)}
                      placeholder={t('ideas.agentPromptPlaceholder')}
                      rows={2}
                      className="flex-1 rounded-md border border-white/80 bg-white/70 px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-purple-300 focus:outline-none"
                    />
                    <button
                      onClick={() => handleRun(skill.id, skill.titleKey)}
                      disabled={isLaunching}
                      className={cn(
                        'flex items-center gap-1 self-end rounded-md px-3 py-1.5 text-xs font-medium text-white transition-colors disabled:opacity-50',
                        skill.btnClass,
                      )}
                    >
                      {isLaunching ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-[10px] text-[var(--muted)]">
                    {t('ideas.agentPromptHint')}
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {/* Marketing skills section */}
        {showMarketingPicker ? (
          <div className="rounded-lg border border-purple-200 bg-purple-50/50 p-3">
            <div className="mb-2 text-xs font-semibold text-purple-700">
              {t('skills.marketing')}
            </div>
            <SkillPicker value={marketingSkillId} onChange={setMarketingSkillId} compact />
            <div className="mt-2">
              <textarea
                value={marketingPrompt}
                onChange={(e) => setMarketingPrompt(e.target.value)}
                placeholder={t('ideas.agentPromptPlaceholder')}
                rows={2}
                className="w-full rounded-md border border-purple-200 bg-white px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-purple-300 focus:outline-none"
              />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                onClick={handleMarketingRun}
                disabled={!!runningSkill}
                className="flex items-center gap-1 rounded-md bg-purple-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-700 disabled:opacity-50"
              >
                {runningSkill ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {t('ideas.agentLaunch')}
              </button>
              <button
                onClick={() => setShowMarketingPicker(false)}
                className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowMarketingPicker(true)}
            className="flex w-full items-center gap-2 rounded-lg border border-dashed border-purple-300 px-3 py-2.5 text-sm text-purple-600 transition-colors hover:border-purple-400 hover:bg-purple-50"
          >
            <Plus className="h-4 w-4" />
            {t('skills.marketing')}
          </button>
        )}
      </div>
    </div>
  );
}
