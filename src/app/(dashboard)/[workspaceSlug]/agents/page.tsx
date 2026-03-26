'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
  Bot,
  Github,
  Globe,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { MessageKey } from '@/lib/i18n/messages';

type AgentSourceType = 'builtin' | 'github' | 'acp';
type LlmProvider = 'anthropic' | 'google';

interface AgentConfig {
  id: string;
  workspaceId: string;
  name: string;
  sourceType: AgentSourceType;
  skillId: string | null;
  llmProvider: LlmProvider;
  llmModel: string | null;
  systemPrompt: string | null;
  functions: string[] | null;
  enabled: boolean;
  githubRepo: string | null;
  githubBranch: string | null;
  githubPath: string | null;
  acpEndpoint: string | null;
  acpAgentName: string | null;
  acpToken: string | null;
  createdAt: string;
  updatedAt: string;
}

type TabId = 'builtin' | 'github' | 'acp';

const BUILTIN_SKILLS = [
  { skillId: 'manager.core.brainstorm', nameKey: 'ideas.agentSkillBrainstorm' as const },
  { skillId: 'manager.core.plan', nameKey: 'ideas.agentSkillPlan' as const },
  { skillId: 'manager.core.execute', nameKey: 'ideas.agentSkillExecute' as const },
] as const;

const AVAILABLE_FUNCTIONS = [
  'listProjects',
  'listIdeaTasks',
  'listIdeaArtifacts',
  'createIdeaArtifact',
  'addIdeaComment',
] as const;

type FunctionKey = (typeof AVAILABLE_FUNCTIONS)[number];

const FUNCTION_I18N: Record<FunctionKey, MessageKey> = {
  listProjects: 'agents.func.listProjects',
  listIdeaTasks: 'agents.func.listIdeaTasks',
  listIdeaArtifacts: 'agents.func.listIdeaArtifacts',
  createIdeaArtifact: 'agents.func.createIdeaArtifact',
  addIdeaComment: 'agents.func.addIdeaComment',
};

const CLAUDE_TOOLS_UI: { id: string; i18nKey: MessageKey; beta?: boolean }[] = [
  { id: 'claude:bash', i18nKey: 'agents.claudeTool.bash' },
  { id: 'claude:text_editor', i18nKey: 'agents.claudeTool.textEditor' },
  { id: 'claude:code_execution', i18nKey: 'agents.claudeTool.codeExecution' },
  { id: 'claude:web_search', i18nKey: 'agents.claudeTool.webSearch' },
  { id: 'claude:web_fetch', i18nKey: 'agents.claudeTool.webFetch' },
];

const GOOGLE_TOOLS_UI: { id: string; i18nKey: MessageKey; beta?: boolean }[] = [
  { id: 'gemini:google_search', i18nKey: 'agents.googleTool.googleSearch' },
];

const LLM_PROVIDER_OPTIONS: { id: LlmProvider; i18nKey: MessageKey }[] = [
  { id: 'anthropic', i18nKey: 'agents.providerAnthropic' },
  { id: 'google', i18nKey: 'agents.providerGoogle' },
];

function unique(items: string[]): string[] {
  return Array.from(new Set(items));
}

function sanitizeProviderFunctions(provider: LlmProvider, functions: string[]): string[] {
  const internal = functions.filter((f) => !f.startsWith('claude:') && !f.startsWith('gemini:'));
  if (provider === 'google') {
    const hasSearch = functions.some(
      (f) => f === 'gemini:google_search' || f === 'claude:web_search' || f === 'claude:web_fetch',
    );
    return unique([...internal, ...(hasSearch ? ['gemini:google_search'] : [])]);
  }

  return unique([...internal, ...functions.filter((f) => f.startsWith('claude:'))]);
}

export default function AgentsPage() {
  const { t } = useLocale();
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const [workspaceId, setWorkspaceId] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('builtin');
  const [configs, setConfigs] = useState<AgentConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => r.json())
      .then((wss: { id: string; slug: string }[]) => {
        const ws = wss.find((w) => w.slug === workspaceSlug);
        if (ws) setWorkspaceId(ws.id);
      })
      .catch(() => {});
  }, [workspaceSlug]);

  const loadConfigs = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/agents`);
      if (res.ok) setConfigs(await res.json());
    } catch {}
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return;
    let cancelled = false;

    async function init() {
      setLoading(true);
      try {
        const [agentsRes, membersData, sessionData] = await Promise.all([
          fetch(`/api/workspaces/${workspaceId}/agents`).then((r) => (r.ok ? r.json() : [])),
          fetch(`/api/workspaces/${workspaceId}/members`).then((r) => r.json()).catch(() => []),
          fetch('/api/auth/session').then((r) => r.json()).catch(() => ({})),
        ]);
        if (cancelled) return;

        const me = (membersData as { role: string; user: { id: string } }[]).find(
          (m) => m.user?.id === (sessionData as { user?: { id?: string } })?.user?.id,
        );
        const owner = me?.role === 'owner';
        setIsOwner(owner);

        if (!cancelled) setConfigs(agentsRes as AgentConfig[]);
      } catch {}
      if (!cancelled) setLoading(false);
    }

    void init();
    return () => { cancelled = true; };
  }, [workspaceId]);

  const builtinConfigs = configs.filter((c) => c.sourceType === 'builtin');
  const githubConfigs = configs.filter((c) => c.sourceType === 'github');
  const acpConfigs = configs.filter((c) => c.sourceType === 'acp');

  const tabs: { id: TabId; label: string; icon: typeof Bot; count: number }[] = [
    { id: 'builtin', label: t('agents.tabBuiltin'), icon: Bot, count: builtinConfigs.length },
    { id: 'github', label: t('agents.tabGithub'), icon: Github, count: githubConfigs.length },
    { id: 'acp', label: t('agents.tabAcp'), icon: Globe, count: acpConfigs.length },
  ];

  if (!workspaceId) {
    return <div className="py-12 text-center text-[var(--muted)]">{t('common.loading')}</div>;
  }

  return (
    <div className="mx-auto max-w-4xl py-6 px-4">
      <h2 className="text-lg font-semibold text-[var(--foreground)]">{t('agents.title')}</h2>

      <div className="mt-4 flex gap-1 border-b border-[var(--border)]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors border-b-2 -mb-px',
              activeTab === tab.id
                ? 'border-[var(--accent)] text-[var(--foreground)]'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)]',
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
            {tab.count > 0 && (
              <span className="ml-1 rounded-full bg-[var(--hover-bg)] px-1.5 py-0.5 text-[10px]">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-[var(--muted)]">
        {activeTab === 'builtin' && t('agents.builtinDesc')}
        {activeTab === 'github' && t('agents.githubDesc')}
        {activeTab === 'acp' && t('agents.acpDesc')}
      </p>

      {loading ? (
        <div className="py-12 text-center text-[var(--muted)]">{t('common.loading')}</div>
      ) : (
        <div className="mt-4 space-y-4">
          {activeTab === 'builtin' && (
            <BuiltinTab configs={builtinConfigs} workspaceId={workspaceId} isOwner={isOwner} onUpdate={loadConfigs} />
          )}
          {activeTab === 'github' && (
            <GithubTab configs={githubConfigs} workspaceId={workspaceId} isOwner={isOwner} onUpdate={loadConfigs} />
          )}
          {activeTab === 'acp' && (
            <AcpTab configs={acpConfigs} workspaceId={workspaceId} isOwner={isOwner} onUpdate={loadConfigs} />
          )}
        </div>
      )}
    </div>
  );
}

function BuiltinTab({
  configs,
  workspaceId,
  isOwner,
  onUpdate,
}: {
  configs: AgentConfig[];
  workspaceId: string;
  isOwner: boolean;
  onUpdate: () => void;
}) {
  const { t } = useLocale();
  const [showForm, setShowForm] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [name, setName] = useState('');
  const [llmProvider, setLlmProvider] = useState<LlmProvider>('anthropic');
  const [llmModel, setLlmModel] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [funcs, setFuncs] = useState<string[]>([...AVAILABLE_FUNCTIONS]);
  const [saving, setSaving] = useState(false);
  const [creatingAll, setCreatingAll] = useState(false);

  const configuredSkillIds = new Set(configs.map((c) => c.skillId));
  const availableSkills = BUILTIN_SKILLS.filter((s) => !configuredSkillIds.has(s.skillId));

  function handleOpenForm() {
    const first = availableSkills[0];
    setSelectedSkillId(first?.skillId ?? '');
    setName(first ? t(first.nameKey) : '');
    setLlmProvider('anthropic');
    setLlmModel('');
    setSystemPrompt('');
    setFuncs([...AVAILABLE_FUNCTIONS]);
    setShowForm(true);
  }

  function handleSkillChange(skillId: string) {
    setSelectedSkillId(skillId);
    const skill = BUILTIN_SKILLS.find((s) => s.skillId === skillId);
    if (skill) setName(t(skill.nameKey));
  }

  function toggleFunc(f: string) {
    setFuncs((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  }

  function handleProviderChange(nextProvider: LlmProvider) {
    setLlmProvider(nextProvider);
    setFuncs((prev) => sanitizeProviderFunctions(nextProvider, prev));
  }

  async function handleAdd() {
    if (!selectedSkillId) return;
    setSaving(true);
    await fetch(`/api/workspaces/${workspaceId}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name || selectedSkillId.split('.').pop(),
        sourceType: 'builtin',
        skillId: selectedSkillId,
        llmProvider,
        llmModel: llmModel || null,
        systemPrompt: systemPrompt || null,
        functions: sanitizeProviderFunctions(llmProvider, funcs),
        enabled: true,
      }),
    });
    setSaving(false);
    setShowForm(false);
    onUpdate();
  }

  async function handleCreateAll() {
    setCreatingAll(true);
    for (const skill of availableSkills) {
      await fetch(`/api/workspaces/${workspaceId}/agents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: t(skill.nameKey),
          sourceType: 'builtin',
          skillId: skill.skillId,
          llmProvider: 'anthropic',
          llmModel: null,
          enabled: true,
          functions: [...AVAILABLE_FUNCTIONS],
        }),
      });
    }
    setCreatingAll(false);
    onUpdate();
  }

  return (
    <>
      {configs.map((config) => (
        <BuiltinCard key={config.id} config={config} workspaceId={workspaceId} isOwner={isOwner} onUpdate={onUpdate} />
      ))}
      {configs.length === 0 && !showForm && (
        <div className="py-8 text-center text-sm text-[var(--muted)]">{t('agents.noConfigs')}</div>
      )}
      {showForm && (
        <div className="rounded-lg border border-[var(--border)] bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-[var(--foreground)]">{t('agents.addBuiltin')}</span>
            <button onClick={() => setShowForm(false)} className="text-[var(--muted)] hover:text-[var(--foreground)]">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-[var(--foreground)]">{t('agents.selectSkill')}</label>
              <select
                value={selectedSkillId}
                onChange={(e) => handleSkillChange(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              >
                {availableSkills.map((skill) => (
                  <option key={skill.skillId} value={skill.skillId}>
                    {t(skill.nameKey)} ({skill.skillId})
                  </option>
                ))}
              </select>
            </div>
            <Field label={t('agents.agentName')} value={name} onChange={setName} placeholder={t('agents.agentNamePlaceholder')} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[var(--foreground)]">{t('agents.provider')}</label>
                <select
                  value={llmProvider}
                  onChange={(e) => handleProviderChange(e.target.value as LlmProvider)}
                  className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {LLM_PROVIDER_OPTIONS.map((providerOption) => (
                    <option key={providerOption.id} value={providerOption.id}>
                      {t(providerOption.i18nKey)}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label={t('agents.model')}
                value={llmModel}
                onChange={setLlmModel}
                placeholder={llmProvider === 'google' ? 'gemini-3.1-pro' : 'claude-sonnet-4-20250514'}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--foreground)]">{t('agents.systemPrompt')}</label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder={t('agents.systemPromptPlaceholder')}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                rows={3}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--foreground)]">{t('agents.functions')}</label>
              <div className="mt-1.5 space-y-1">
                {AVAILABLE_FUNCTIONS.map((f) => (
                  <label key={f} className="flex items-center gap-2 text-sm text-[var(--foreground)]">
                    <input
                      type="checkbox"
                      checked={funcs.includes(f)}
                      onChange={() => toggleFunc(f)}
                      className="accent-[var(--accent)]"
                    />
                    {t(FUNCTION_I18N[f])}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--foreground)]">
                {llmProvider === 'google' ? t('agents.googleTools') : t('agents.claudeTools')}
              </label>
              <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                {llmProvider === 'google' ? t('agents.googleToolsNote') : t('agents.claudeToolsNote')}
              </p>
              <div className="mt-1.5 space-y-1">
                {(llmProvider === 'google' ? GOOGLE_TOOLS_UI : CLAUDE_TOOLS_UI).map((tool) => (
                  <label key={tool.id} className="flex items-center gap-2 text-sm text-[var(--foreground)]">
                    <input
                      type="checkbox"
                      checked={funcs.includes(tool.id)}
                      onChange={() => toggleFunc(tool.id)}
                      className="accent-[var(--accent)]"
                    />
                    {t(tool.i18nKey)}
                    {tool.beta && (
                      <span className="rounded bg-[var(--hover-bg)] px-1 py-0.5 text-[9px] font-medium text-[var(--muted)]">beta</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={handleAdd}
            disabled={saving || !selectedSkillId}
            className="mt-4 rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? t('agents.saving') : t('agents.save')}
          </button>
        </div>
      )}
      {isOwner && !showForm && availableSkills.length > 0 && (
        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenForm}
            className="flex flex-1 items-center gap-1.5 rounded-md border border-dashed border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--foreground)] transition-colors justify-center"
          >
            <Plus className="h-4 w-4" />
            {t('agents.addBuiltin')}
          </button>
          {availableSkills.length >= 2 && (
            <button
              onClick={handleCreateAll}
              disabled={creatingAll}
              className="rounded-md border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--foreground)] transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {creatingAll ? t('agents.saving') : t('agents.initAllBuiltin')}
            </button>
          )}
        </div>
      )}
    </>
  );
}

function BuiltinCard({
  config,
  workspaceId,
  isOwner,
  onUpdate,
}: {
  config: AgentConfig;
  workspaceId: string;
  isOwner: boolean;
  onUpdate: () => void;
}) {
  const { t } = useLocale();
  const [prompt, setPrompt] = useState(config.systemPrompt ?? '');
  const [llmProvider, setLlmProvider] = useState<LlmProvider>(config.llmProvider ?? 'anthropic');
  const [llmModel, setLlmModel] = useState(config.llmModel ?? '');
  const [funcs, setFuncs] = useState<string[]>(config.functions ?? [...AVAILABLE_FUNCTIONS]);
  const [enabled, setEnabled] = useState(config.enabled);
  const [saving, setSaving] = useState(false);

  const skillMeta = BUILTIN_SKILLS.find((s) => s.skillId === config.skillId);
  const label = skillMeta ? t(skillMeta.nameKey) : config.name;

  async function handleSave() {
    setSaving(true);
    await fetch(`/api/workspaces/${workspaceId}/agents/${config.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        llmProvider,
        llmModel: llmModel || null,
        systemPrompt: prompt || null,
        functions: sanitizeProviderFunctions(llmProvider, funcs),
        enabled,
      }),
    });
    setSaving(false);
    onUpdate();
  }

  function toggleFunc(f: string) {
    setFuncs((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  }

  function handleProviderChange(nextProvider: LlmProvider) {
    setLlmProvider(nextProvider);
    setFuncs((prev) => sanitizeProviderFunctions(nextProvider, prev));
  }

  return (
    <div className="rounded-lg border border-[var(--border)] bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-[var(--accent)]" />
          <span className="text-sm font-semibold text-[var(--foreground)]">{label}</span>
          <span className="text-[10px] text-[var(--muted)]">{config.skillId}</span>
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
          {t('agents.enabled')}
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={!isOwner}
            className="accent-[var(--accent)]"
          />
        </label>
      </div>

      <div className="mt-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-[var(--foreground)]">{t('agents.provider')}</label>
            <select
              value={llmProvider}
              onChange={(e) => handleProviderChange(e.target.value as LlmProvider)}
              disabled={!isOwner}
              className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
            >
              {LLM_PROVIDER_OPTIONS.map((providerOption) => (
                <option key={providerOption.id} value={providerOption.id}>
                  {t(providerOption.i18nKey)}
                </option>
              ))}
            </select>
          </div>
          <Field
            label={t('agents.model')}
            value={llmModel}
            onChange={setLlmModel}
            placeholder={llmProvider === 'google' ? 'gemini-3.1-pro' : 'claude-sonnet-4-20250514'}
            disabled={!isOwner}
          />
        </div>
      </div>

      <div className="mt-3">
        <label className="text-xs font-medium text-[var(--foreground)]">{t('agents.systemPrompt')}</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={!isOwner}
          placeholder={t('agents.systemPromptPlaceholder')}
          className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
          rows={3}
        />
      </div>

      <div className="mt-3">
        <label className="text-xs font-medium text-[var(--foreground)]">{t('agents.functions')}</label>
        <div className="mt-1.5 space-y-1">
          {AVAILABLE_FUNCTIONS.map((f) => (
            <label key={f} className="flex items-center gap-2 text-sm text-[var(--foreground)]">
              <input
                type="checkbox"
                checked={funcs.includes(f)}
                onChange={() => toggleFunc(f)}
                disabled={!isOwner}
                className="accent-[var(--accent)]"
              />
              {t(FUNCTION_I18N[f])}
            </label>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <label className="text-xs font-medium text-[var(--foreground)]">
          {llmProvider === 'google' ? t('agents.googleTools') : t('agents.claudeTools')}
        </label>
        <p className="mt-0.5 text-[10px] text-[var(--muted)]">
          {llmProvider === 'google' ? t('agents.googleToolsNote') : t('agents.claudeToolsNote')}
        </p>
        <div className="mt-1.5 space-y-1">
          {(llmProvider === 'google' ? GOOGLE_TOOLS_UI : CLAUDE_TOOLS_UI).map((tool) => (
            <label key={tool.id} className="flex items-center gap-2 text-sm text-[var(--foreground)]">
              <input
                type="checkbox"
                checked={funcs.includes(tool.id)}
                onChange={() => toggleFunc(tool.id)}
                disabled={!isOwner}
                className="accent-[var(--accent)]"
              />
              {t(tool.i18nKey)}
              {tool.beta && (
                <span className="rounded bg-[var(--hover-bg)] px-1 py-0.5 text-[9px] font-medium text-[var(--muted)]">beta</span>
              )}
            </label>
          ))}
        </div>
      </div>

      {isOwner && (
        <button
          onClick={handleSave}
          disabled={saving}
          className="mt-4 rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? t('agents.saving') : t('agents.save')}
        </button>
      )}
    </div>
  );
}

function GithubTab({
  configs,
  workspaceId,
  isOwner,
  onUpdate,
}: {
  configs: AgentConfig[];
  workspaceId: string;
  isOwner: boolean;
  onUpdate: () => void;
}) {
  const { t } = useLocale();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [repo, setRepo] = useState('');
  const [branch, setBranch] = useState('main');
  const [path, setPath] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    if (!repo.trim()) return;
    setSaving(true);
    const repoClean = repo.replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
    await fetch(`/api/workspaces/${workspaceId}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name || repoClean.split('/').pop() || 'GitHub Agent',
        sourceType: 'github',
        githubRepo: repoClean,
        githubBranch: branch || 'main',
        githubPath: path || null,
      }),
    });
    setSaving(false);
    setShowForm(false);
    setName('');
    setRepo('');
    setBranch('main');
    setPath('');
    onUpdate();
  }

  return (
    <>
      {configs.map((config) => (
        <GithubCard key={config.id} config={config} workspaceId={workspaceId} isOwner={isOwner} onUpdate={onUpdate} />
      ))}
      {configs.length === 0 && !showForm && (
        <div className="py-8 text-center text-sm text-[var(--muted)]">{t('agents.noConfigs')}</div>
      )}
      {showForm && (
        <div className="rounded-lg border border-[var(--border)] bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-[var(--foreground)]">{t('agents.addGithub')}</span>
            <button onClick={() => setShowForm(false)} className="text-[var(--muted)] hover:text-[var(--foreground)]">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3">
            <Field label={t('agents.agentName')} value={name} onChange={setName} placeholder={t('agents.agentNamePlaceholder')} />
            <Field label={t('agents.repoUrl')} value={repo} onChange={setRepo} placeholder="owner/repo" />
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('agents.branch')} value={branch} onChange={setBranch} placeholder="main" />
              <Field label={t('agents.path')} value={path} onChange={setPath} placeholder="agents/my-agent.yaml" />
            </div>
          </div>
          <button
            onClick={handleAdd}
            disabled={saving || !repo.trim()}
            className="mt-4 rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? t('agents.saving') : t('agents.save')}
          </button>
        </div>
      )}
      {isOwner && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 rounded-md border border-dashed border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--foreground)] transition-colors w-full justify-center"
        >
          <Plus className="h-4 w-4" />
          {t('agents.addGithub')}
        </button>
      )}
    </>
  );
}

function GithubCard({
  config,
  workspaceId,
  isOwner,
  onUpdate,
}: {
  config: AgentConfig;
  workspaceId: string;
  isOwner: boolean;
  onUpdate: () => void;
}) {
  const { t } = useLocale();
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/agents/${config.id}/test`, { method: 'POST' });
      const data = await res.json();
      setTestResult(data);
    } catch {
      setTestResult({ success: false, error: 'Request failed' });
    }
    setTesting(false);
  }

  async function handleDelete() {
    if (!confirm(t('agents.confirmDelete'))) return;
    setDeleting(true);
    await fetch(`/api/workspaces/${workspaceId}/agents/${config.id}`, { method: 'DELETE' });
    setDeleting(false);
    onUpdate();
  }

  return (
    <div className="rounded-lg border border-[var(--border)] bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Github className="h-5 w-5 text-[var(--foreground)]" />
          <span className="text-sm font-semibold text-[var(--foreground)]">{config.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge result={testResult} testing={testing} />
          {isOwner && (
            <>
              <button
                onClick={handleTest}
                disabled={testing}
                className="rounded-md border border-[var(--border)] px-2 py-1 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50"
              >
                {testing ? t('agents.testing') : t('agents.testConnection')}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-md p-1 text-[var(--muted)] hover:text-red-500 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
        <span>{config.githubRepo}</span>
        {config.githubBranch && <span>branch: {config.githubBranch}</span>}
        {config.githubPath && <span>path: {config.githubPath}</span>}
      </div>
    </div>
  );
}

function AcpTab({
  configs,
  workspaceId,
  isOwner,
  onUpdate,
}: {
  configs: AgentConfig[];
  workspaceId: string;
  isOwner: boolean;
  onUpdate: () => void;
}) {
  const { t } = useLocale();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [agentName, setAgentName] = useState('');
  const [token, setToken] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    if (!endpoint.trim()) return;
    setSaving(true);
    await fetch(`/api/workspaces/${workspaceId}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name || 'ACP Agent',
        sourceType: 'acp',
        acpEndpoint: endpoint,
        acpAgentName: agentName || null,
        acpToken: token || null,
      }),
    });
    setSaving(false);
    setShowForm(false);
    setName('');
    setEndpoint('');
    setAgentName('');
    setToken('');
    onUpdate();
  }

  return (
    <>
      {configs.map((config) => (
        <AcpCard key={config.id} config={config} workspaceId={workspaceId} isOwner={isOwner} onUpdate={onUpdate} />
      ))}
      {configs.length === 0 && !showForm && (
        <div className="py-8 text-center text-sm text-[var(--muted)]">{t('agents.noConfigs')}</div>
      )}
      {showForm && (
        <div className="rounded-lg border border-[var(--border)] bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-[var(--foreground)]">{t('agents.addAcp')}</span>
            <button onClick={() => setShowForm(false)} className="text-[var(--muted)] hover:text-[var(--foreground)]">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3">
            <Field label={t('agents.agentName')} value={name} onChange={setName} placeholder={t('agents.agentNamePlaceholder')} />
            <Field label={t('agents.acpEndpoint')} value={endpoint} onChange={setEndpoint} placeholder="https://api.example.com/acp" />
            <Field label={t('agents.acpAgentName')} value={agentName} onChange={setAgentName} placeholder="agent-name" />
            <Field label={t('agents.acpToken')} value={token} onChange={setToken} placeholder="Bearer token" type="password" />
          </div>
          <button
            onClick={handleAdd}
            disabled={saving || !endpoint.trim()}
            className="mt-4 rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? t('agents.saving') : t('agents.save')}
          </button>
        </div>
      )}
      {isOwner && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 rounded-md border border-dashed border-[var(--border)] px-4 py-2.5 text-sm text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--foreground)] transition-colors w-full justify-center"
        >
          <Plus className="h-4 w-4" />
          {t('agents.addAcp')}
        </button>
      )}
    </>
  );
}

function AcpCard({
  config,
  workspaceId,
  isOwner,
  onUpdate,
}: {
  config: AgentConfig;
  workspaceId: string;
  isOwner: boolean;
  onUpdate: () => void;
}) {
  const { t } = useLocale();
  const [enabled, setEnabled] = useState(config.enabled);
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleToggle(next: boolean) {
    setEnabled(next);
    await fetch(`/api/workspaces/${workspaceId}/agents/${config.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: next }),
    });
    onUpdate();
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/agents/${config.id}/test`, { method: 'POST' });
      const data = await res.json();
      setTestResult(data);
    } catch {
      setTestResult({ success: false, error: 'Request failed' });
    }
    setTesting(false);
  }

  async function handleDelete() {
    if (!confirm(t('agents.confirmDelete'))) return;
    setDeleting(true);
    await fetch(`/api/workspaces/${workspaceId}/agents/${config.id}`, { method: 'DELETE' });
    setDeleting(false);
    onUpdate();
  }

  return (
    <div className="rounded-lg border border-[var(--border)] bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-[var(--accent)]" />
          <span className="text-sm font-semibold text-[var(--foreground)]">{config.name}</span>
          {config.acpAgentName && (
            <span className="text-[10px] text-[var(--muted)]">{config.acpAgentName}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge result={testResult} testing={testing} />
          {isOwner && (
            <>
              <label className="flex items-center gap-1 text-xs text-[var(--muted)]">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => handleToggle(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
              </label>
              <button
                onClick={handleTest}
                disabled={testing}
                className="rounded-md border border-[var(--border)] px-2 py-1 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50"
              >
                {testing ? t('agents.testing') : t('agents.testConnection')}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-md p-1 text-[var(--muted)] hover:text-red-500 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="mt-2 text-xs text-[var(--muted)] truncate">{config.acpEndpoint}</div>
    </div>
  );
}

function StatusBadge({
  result,
  testing,
}: {
  result: { success: boolean; error?: string } | null;
  testing: boolean;
}) {
  const { t } = useLocale();
  if (testing) {
    return (
      <span className="flex items-center gap-1 text-xs text-[var(--muted)]">
        <Loader2 className="h-3 w-3 animate-spin" />
      </span>
    );
  }
  if (!result) return null;
  if (result.success) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-[#DBEDDB] px-2 py-0.5 text-[10px] font-medium text-[#4D7C55]">
        <Check className="h-3 w-3" />
        {t('agents.connected')}
      </span>
    );
  }
  return (
    <span
      className="flex items-center gap-1 rounded-full bg-[#FFE2DD] px-2 py-0.5 text-[10px] font-medium text-[#C4554D]"
      title={result.error}
    >
      <AlertCircle className="h-3 w-3" />
      {t('agents.connectionError')}
    </span>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-[var(--foreground)]">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] px-3 py-1.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
      />
    </div>
  );
}
