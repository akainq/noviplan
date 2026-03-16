'use client';

import { signOut, useSession } from 'next-auth/react';
import { LogOut, User } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

export function Header() {
  const { t } = useLocale();
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="flex h-11 items-center justify-between border-b border-[var(--border)] bg-white px-4">
      <div className="text-sm font-semibold text-[var(--foreground)]">Lean PM</div>

      <div className="flex items-center gap-3">
        <LanguageSwitcher compact />
        <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-2 rounded-md px-2 py-1 text-sm text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)]"
        >
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-200 text-xs font-medium text-orange-700">
            {session?.user?.name?.charAt(0)?.toUpperCase() ?? <User className="h-3.5 w-3.5" />}
          </div>
          <span className="hidden sm:inline text-[var(--foreground)]">{session?.user?.name}</span>
        </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-50 mt-1 w-52 rounded-lg border border-[var(--border)] bg-white py-1 shadow-lg">
            <div className="border-b border-[var(--border)] px-3 py-2">
              <p className="text-sm font-medium text-[var(--foreground)]">{session?.user?.name}</p>
              <p className="text-xs text-[var(--muted)]">{session?.user?.email}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)]"
            >
              <LogOut className="h-4 w-4" />
              {t('common.logout')}
            </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
