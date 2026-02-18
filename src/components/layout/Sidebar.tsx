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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';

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

export function Sidebar({
  workspaceSlug,
  workspaceId,
  workspaceName,
  projects,
  userName,
  userEmail,
  role,
}: SidebarProps) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(true);
  const [userMenu, setUserMenu] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [copied, setCopied] = useState(false);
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
                Пригласить участника
              </button>
            )}
            <Link
              href="/workspaces"
              className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
              onClick={() => setUserMenu(false)}
            >
              Сменить workspace
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--hover-bg)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Выйти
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
          Обзор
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
          Задачи
        </Link>

        <div className="mt-4">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex w-full items-center gap-1 px-2 py-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            Проекты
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
                        <NavItem href={`${projectBase}/board`} icon={KanbanSquare} label="Доска" pathname={pathname} />
                        <NavItem href={`${projectBase}/backlog`} icon={ListTodo} label="Бэклог" pathname={pathname} />
                        <NavItem href={`${projectBase}/sprints`} icon={Gauge} label="Спринты" pathname={pathname} />
                        <NavItem href={`${projectBase}/diagram`} icon={GanttChart} label="Диаграмма" pathname={pathname} />
                        <NavItem href={`${projectBase}/settings`} icon={Settings} label="Настройки" pathname={pathname} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Invite dialog */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">Пригласить в команду</h3>
              <button onClick={() => setInviteOpen(false)} className="rounded p-1 text-[var(--muted)] hover:bg-[var(--hover-bg)]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-[var(--muted)]">
              Создайте ссылку-приглашение. Любой зарегистрированный пользователь сможет присоединиться к «{workspaceName}» по этой ссылке. Действует 7 дней.
            </p>

            {!inviteLink ? (
              <button
                onClick={generateInvite}
                disabled={inviteLoading}
                className="mt-4 w-full rounded-md bg-[var(--accent)] py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {inviteLoading ? 'Создание...' : 'Создать ссылку'}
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
                    {copied ? <><Check className="h-3 w-3" /> Скопировано</> : <><Copy className="h-3 w-3" /> Копировать</>}
                  </button>
                </div>
                <button
                  onClick={generateInvite}
                  className="mt-2 text-xs text-[var(--accent)] hover:underline"
                >
                  Создать новую ссылку
                </button>
              </div>
            )}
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
