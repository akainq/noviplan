'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  LayoutDashboard,
  KanbanSquare,
  ListTodo,
  Gauge,
  GanttChart,
  FileText,
  Settings,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  LogOut,
  UserPlus,
  Copy,
  Check,
  X,
  List,
  KeyRound,
  Lightbulb,
  Bot,
  BookOpen,
  Route,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

interface Project {
  id: string;
  name: string;
}

interface SidebarProps {
  workspaceSlug: string;
  workspaceId: string;
  workspaceName: string;
  projects: Project[];
  userName: string;
  userEmail: string;
  role: string;
}

interface McpTokenState {
  enabled: boolean;
  token: {
    tokenHint: string;
    createdAt: string;
    lastUsedAt: string | null;
  } | null;
}

export function Sidebar({
  workspaceSlug,
  workspaceId,
  workspaceName,
  projects,
  userName,
  userEmail,
  role,
}: SidebarProps) {
  const { t } = useLocale();
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(true);
  const [userMenu, setUserMenu] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);
  const [mcpLoading, setMcpLoading] = useState(false);
  const [mcpError, setMcpError] = useState('');
  const [mcpState, setMcpState] = useState<McpTokenState | null>(null);
  const [mcpPlainToken, setMcpPlainToken] = useState('');
  const [mcpCopiedToken, setMcpCopiedToken] = useState(false);
  const [mcpCopiedConfig, setMcpCopiedConfig] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isOwner = role === 'owner';

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function generateInvite() {
    setInviteLoading(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiresInDays: 7 }),
      });
      if (res.ok) {
        const data = await res.json();
        const link = `${window.location.origin}/invite/${data.token}`;
        setInviteLink(link);
      }
    } catch {}
    setInviteLoading(false);
  }

  function handleCopy() {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function openInviteDialog() {
    setUserMenu(false);
    setInviteOpen(true);
    setInviteLink('');
    setCopied(false);
  }

  async function loadMcpState() {
    setMcpLoading(true);
    setMcpError('');
    try {
      const res = await fetch('/api/mcp/token');
      if (!res.ok) {
        setMcpError(t('mcp.errorLoad'));
        return;
      }
      const data = (await res.json()) as McpTokenState;
      setMcpState(data);
    } catch {
      setMcpError(t('mcp.errorLoad'));
    } finally {
      setMcpLoading(false);
    }
  }

  function openMcpDialog() {
    setUserMenu(false);
    setMcpOpen(true);
    setMcpPlainToken('');
    setMcpCopiedToken(false);
    setMcpCopiedConfig(false);
    void loadMcpState();
  }

  async function createMcpToken() {
    setMcpLoading(true);
    setMcpError('');
    try {
      const res = await fetch('/api/mcp/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rotate: true }),
      });
      if (!res.ok) {
        setMcpError(t('mcp.errorGenerate'));
        return;
      }
      const data = await res.json();
      setMcpPlainToken(data.token ?? '');
      await loadMcpState();
    } catch {
      setMcpError(t('mcp.errorGenerate'));
    } finally {
      setMcpLoading(false);
    }
  }

  async function revokeMcpToken() {
    setMcpLoading(true);
    setMcpError('');
    try {
      const res = await fetch('/api/mcp/token', { method: 'DELETE' });
      if (!res.ok) {
        setMcpError(t('mcp.errorRevoke'));
        return;
      }
      setMcpPlainToken('');
      await loadMcpState();
    } catch {
      setMcpError(t('mcp.errorRevoke'));
    } finally {
      setMcpLoading(false);
    }
  }

  function mcpConfigSnippet() {
    const url = `${window.location.origin}/api/mcp`;
    const token = mcpPlainToken || '<paste_token_here>';
    return JSON.stringify(
      {
        mcpServers: {
          noviplan: {
            transport: 'streamable-http',
            url,
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        },
      },
      null,
      2,
    );
  }

  return (
    <aside className="flex h-full w-60 flex-col bg-[var(--sidebar-bg)]">
      {/* Workspace + User header */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setUserMenu(!userMenu)}
          className="flex w-full items-center gap-2 px-3 py-3 text-left hover:bg-[var(--hover-bg)] transition-colors"
        >
          <div className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-semibold text-white bg-gradient-to-br from-blue-500 to-purple-500">
            {workspaceName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-[var(--foreground)]">{workspaceName}</div>
            <div className="truncate text-[11px] text-[var(--muted)]">{userName}</div>
          </div>
          <ChevronDown className="h-3 w-3 text-[var(--muted)]" />
        </button>

        {userMenu && (
          <div className="absolute left-2 right-2 top-full z-50 rounded-lg border border-[var(--border)] bg-white py-1 shadow-lg">
            <div className="border-b border-[var(--border)] px-3 py-2">
              <p className="text-sm font-medium text-[var(--foreground)]">{userName}</p>
              <p className="text-xs text-[var(--muted)]">{userEmail}</p>
            </div>
            {isOwner && (
              <button
                onClick={openInviteDialog}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[var(--muted)]" />
                {t('sidebar.inviteMember')}
              </button>
            )}
            <button
              onClick={openMcpDialog}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[var(--muted)]" />
              {t('sidebar.enableMcp')}
            </button>
            <Link
              href="/workspaces"
              className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
              onClick={() => setUserMenu(false)}
            >
              {t('sidebar.switchWorkspace')}
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('common.logout')}
            </button>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-1.5 pb-3">
        <Link
          href={`/${workspaceSlug}`}
          className={cn(
            'flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors',
            pathname === `/${workspaceSlug}`
              ? 'bg-[var(--hover-bg)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]',
          )}
        >
          <LayoutDashboard className="h-4 w-4 opacity-60" />
          {t('sidebar.overview')}
        </Link>

        <Link
          href={`/${workspaceSlug}/tasks`}
          className={cn(
            'mt-0.5 flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors',
            pathname === `/${workspaceSlug}/tasks`
              ? 'bg-[var(--hover-bg)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]',
          )}
        >
          <List className="h-4 w-4 opacity-60" />
          {t('sidebar.tasks')}
        </Link>

        <Link
          href={`/${workspaceSlug}/ideas`}
          className={cn(
            'mt-0.5 flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors',
            pathname === `/${workspaceSlug}/ideas` || pathname.startsWith(`/${workspaceSlug}/ideas/`)
              ? 'bg-[var(--hover-bg)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]',
          )}
        >
          <Lightbulb className="h-4 w-4 opacity-60" />
          {t('sidebar.ideas')}
        </Link>

        <Link
          href={`/${workspaceSlug}/agents`}
          className={cn(
            'mt-0.5 flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors',
            pathname === `/${workspaceSlug}/agents`
              ? 'bg-[var(--hover-bg)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]',
          )}
        >
          <Bot className="h-4 w-4 opacity-60" />
          {t('sidebar.agents')}
        </Link>

        <Link
          href={`/${workspaceSlug}/agents/library`}
          className={cn(
            'mt-0.5 flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors',
            pathname === `/${workspaceSlug}/agents/library`
              ? 'bg-[var(--hover-bg)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]',
          )}
        >
          <BookOpen className="h-4 w-4 opacity-60" />
          {t('sidebar.skillLibrary')}
        </Link>

        <Link
          href={`/${workspaceSlug}/settings`}
          className={cn(
            'mt-0.5 flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors',
            pathname === `/${workspaceSlug}/settings`
              ? 'bg-[var(--hover-bg)] text-[var(--foreground)]'
              : 'text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]',
          )}
        >
          <KeyRound className="h-4 w-4 opacity-60" />
          ENV Keys
        </Link>

        <div className="mt-4">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex w-full items-center gap-1 px-2 py-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            {t('sidebar.projects')}
          </button>

          {expanded && (
            <div className="mt-0.5 space-y-px">
              {projects.map((project) => {
                const projectBase = `/${workspaceSlug}/${project.id}`;
                const isActive = pathname.startsWith(projectBase);

                return (
                  <div key={project.id}>
                    <Link
                      href={`${projectBase}/board`}
                      className={cn(
                        'flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors',
                        isActive
                          ? 'bg-[var(--hover-bg)] text-[var(--foreground)] font-medium'
                          : 'text-[var(--muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]',
                      )}
                    >
                      <FolderOpen className="h-4 w-4 opacity-50" />
                      <span className="truncate">{project.name}</span>
                    </Link>

                    {isActive && (
                      <div className="ml-4 mt-px space-y-px border-l border-[var(--border)] pl-2">
                        <NavItem href={`${projectBase}/board`} icon={KanbanSquare} label={t('sidebar.board')} pathname={pathname} />
                        <NavItem href={`${projectBase}/backlog`} icon={ListTodo} label={t('sidebar.backlog')} pathname={pathname} />
                        <NavItem href={`${projectBase}/sprints`} icon={Gauge} label={t('sidebar.sprints')} pathname={pathname} />
                        <NavItem href={`${projectBase}/artifacts`} icon={FileText} label={t('sidebar.artifacts')} pathname={pathname} />
                        <NavItem href={`${projectBase}/roadmap`} icon={Route} label={t('sidebar.roadmap')} pathname={pathname} />
                        <NavItem href={`${projectBase}/diagram`} icon={GanttChart} label={t('sidebar.diagram')} pathname={pathname} />
                        <NavItem href={`${projectBase}/settings`} icon={Settings} label={t('sidebar.settings')} pathname={pathname} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Language switcher — always visible at bottom of sidebar */}
      <div className="border-t border-[var(--border)] px-3 py-2">
        <LanguageSwitcher compact />
      </div>

      {/* Invite dialog */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">{t('sidebar.inviteTeam')}</h3>
              <button onClick={() => setInviteOpen(false)} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-[var(--muted)]">
              {t('sidebar.inviteDescription', { workspaceName })}
            </p>

            {!inviteLink ? (
              <button
                onClick={generateInvite}
                disabled={inviteLoading}
                className="mt-4 w-full rounded-md bg-[var(--accent)] py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {inviteLoading ? t('sidebar.creating') : t('sidebar.createInviteLink')}
              </button>
            ) : (
              <div className="mt-4">
                <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-2">
                  <input
                    value={inviteLink}
                    readOnly
                    className="min-w-0 flex-1 bg-transparent text-xs text-[var(--foreground)] focus:outline-none"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    onClick={handleCopy}
                    className={cn(
                      'flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                      copied
                        ? 'bg-[#DBEDDB] text-[#4D7C55]'
                        : 'bg-[var(--accent)] text-white hover:opacity-90',
                    )}
                  >
                    {copied ? <><Check className="h-3 w-3" /> {t('sidebar.copied')}</> : <><Copy className="h-3 w-3" /> {t('sidebar.copy')}</>}
                  </button>
                </div>
                <button
                  onClick={generateInvite}
                  className="mt-2 text-xs text-[var(--accent)] hover:underline"
                >
                  {t('sidebar.createNewLink')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {mcpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-2xl rounded-lg border border-[var(--border)] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">
                {t('mcp.title')}
              </h3>
              <button
                onClick={() => setMcpOpen(false)}
                className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-[var(--muted)]">{t('mcp.description')}</p>

            <div className="mt-4 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
              <div className="text-xs font-medium text-[var(--foreground)]">
                {mcpState?.enabled ? t('mcp.statusEnabled') : t('mcp.statusDisabled')}
              </div>
              {mcpState?.token?.tokenHint && (
                <div className="mt-1 text-xs text-[var(--muted)]">
                  {t('mcp.tokenHint', { tokenHint: mcpState.token.tokenHint })}
                </div>
              )}
            </div>

            {mcpError && (
              <div className="mt-3 rounded-md bg-[#FFE2DD] px-3 py-2 text-xs text-[#C4554D]">
                {mcpError}
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={createMcpToken}
                disabled={mcpLoading}
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {mcpState?.enabled ? t('mcp.rotateToken') : t('mcp.generateToken')}
              </button>
              {mcpState?.enabled && (
                <button
                  onClick={revokeMcpToken}
                  disabled={mcpLoading}
                  className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)] disabled:opacity-50"
                >
                  {t('mcp.revokeToken')}
                </button>
              )}
              <button
                onClick={() => setMcpOpen(false)}
                className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--hover-bg)]"
              >
                {t('mcp.close')}
              </button>
            </div>

            {mcpPlainToken && (
              <div className="mt-4">
                <div className="text-xs font-medium text-[var(--foreground)]">
                  {t('mcp.generatedToken')}
                </div>
                <div className="mt-1 text-xs text-[var(--muted)]">
                  {t('mcp.generatedTokenHint')}
                </div>
                <div className="mt-2 flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--sidebar-bg)] p-2">
                  <input
                    readOnly
                    value={mcpPlainToken}
                    className="min-w-0 flex-1 bg-transparent text-xs text-[var(--foreground)] focus:outline-none"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(mcpPlainToken);
                      setMcpCopiedToken(true);
                      setTimeout(() => setMcpCopiedToken(false), 2000);
                    }}
                    className={cn(
                      'flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium',
                      mcpCopiedToken
                        ? 'bg-[#DBEDDB] text-[#4D7C55]'
                        : 'bg-[var(--accent)] text-white',
                    )}
                  >
                    {mcpCopiedToken ? (
                      <>
                        <Check className="h-3 w-3" /> {t('sidebar.copied')}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> {t('mcp.copyToken')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4">
              <div className="text-xs font-medium text-[var(--foreground)]">
                {t('mcp.configTitle')}
              </div>
              <pre className="mt-2 max-h-56 overflow-auto rounded-md border border-[var(--border)] bg-[#0f1115] p-3 text-[11px] text-[#d7dce3]">
                {mcpConfigSnippet()}
              </pre>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(mcpConfigSnippet());
                  setMcpCopiedConfig(true);
                  setTimeout(() => setMcpCopiedConfig(false), 2000);
                }}
                className={cn(
                  'mt-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium',
                  mcpCopiedConfig
                    ? 'bg-[#DBEDDB] text-[#4D7C55]'
                    : 'bg-[var(--accent)] text-white',
                )}
              >
                {mcpCopiedConfig ? (
                  <>
                    <Check className="h-3 w-3" /> {t('sidebar.copied')}
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> {t('mcp.copyConfig')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

function NavItem({
  href,
  icon: Icon,
  label,
  pathname,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  pathname: string;
}) {
  const isActive = pathname === href;

  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-2 rounded-md px-2 py-0.5 text-xs transition-colors',
        isActive
          ? 'text-[var(--foreground)] font-medium'
          : 'text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--hover-bg)]',
      )}
    >
      <Icon className="h-3.5 w-3.5 opacity-50" />
      {label}
    </Link>
  );
}
