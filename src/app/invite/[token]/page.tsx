'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Users, Check, AlertCircle, Loader2 } from 'lucide-react';

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();

  const [status, setStatus] = useState<'loading' | 'ready' | 'accepting' | 'done' | 'error'>('loading');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceSlug, setWorkspaceSlug] = useState('');
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/invite/${token}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json();
          setError(data.error || 'Приглашение недействительно');
          setStatus('error');
          return;
        }
        const data = await res.json();
        setWorkspaceName(data.workspaceName);
        setWorkspaceSlug(data.workspaceSlug);
        setAlreadyMember(data.alreadyMember);
        setStatus('ready');
      })
      .catch(() => {
        setError('Ошибка загрузки');
        setStatus('error');
      });
  }, [token]);

  async function handleAccept() {
    setStatus('accepting');
    try {
      const res = await fetch(`/api/invite/${token}`, { method: 'POST' });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Ошибка');
        setStatus('error');
        return;
      }
      const data = await res.json();
      setStatus('done');
      setTimeout(() => router.push(`/${data.slug}`), 1500);
    } catch {
      setError('Ошибка сети');
      setStatus('error');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-sm text-center">
        {status === 'loading' && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
            <p className="text-sm text-[var(--muted)]">Проверка приглашения...</p>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFE2DD]">
              <AlertCircle className="h-6 w-6 text-[#C4554D]" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Ошибка</h2>
            <p className="text-sm text-[var(--muted)]">{error}</p>
            <button
              onClick={() => router.push('/workspaces')}
              className="mt-4 rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              На главную
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D3E5EF]">
              <Users className="h-6 w-6 text-[#527CCA]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--foreground)]">
                Приглашение в команду
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Вас приглашают в <span className="font-medium text-[var(--foreground)]">{workspaceName}</span>
              </p>
            </div>

            {alreadyMember ? (
              <>
                <p className="text-sm text-[var(--muted)]">Вы уже участник этой команды.</p>
                <button
                  onClick={() => router.push(`/${workspaceSlug}`)}
                  className="rounded-md bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
                >
                  Перейти
                </button>
              </>
            ) : (
              <button
                onClick={handleAccept}
                className="rounded-md bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90"
              >
                Принять приглашение
              </button>
            )}
          </div>
        )}

        {status === 'accepting' && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
            <p className="text-sm text-[var(--muted)]">Присоединение...</p>
          </div>
        )}

        {status === 'done' && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DBEDDB]">
              <Check className="h-6 w-6 text-[#4D7C55]" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">Добро пожаловать!</h2>
            <p className="text-sm text-[var(--muted)]">Перенаправление...</p>
          </div>
        )}
      </div>
    </div>
  );
}
