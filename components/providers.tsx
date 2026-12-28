'use client';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { homeFor, type Conversation, type Message, type Session } from '@/lib/api';

function useApp() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [list, setList] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [theme, setTheme] = useState('light');
  const [toasts, setToasts] = useState<{ id: number; kind: string; text: string }[]>([]);

  const read = (s: Storage, k: string) => { try { return JSON.parse(s.getItem(k) ?? 'null'); } catch { return null; } };
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const login = (s: Session | null) => {
    setSession(s);
    if (s) sessionStorage.setItem('condo.session.v1', JSON.stringify(s));
    else sessionStorage.removeItem('condo.session.v1');
  };

  useEffect(() => {
    setSession(read(sessionStorage, 'condo.session.v1'));
    setList(read(localStorage, 'condo.history.v1') ?? []);
    setTheme(localStorage.getItem('condo.theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    setReady(true);
    const expired = () => login(null);
    addEventListener('expired', expired);
    return () => removeEventListener('expired', expired);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem('condo.history.v1', JSON.stringify(list)); }, [ready, list]);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('condo.theme', theme);
  }, [ready, theme]);

  return {
    ready, session, login, list, activeId, setActiveId, theme, toasts, dismiss,
    active: list.find((c) => c.id === activeId),
    toggleTheme: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
    toast(kind: 'success' | 'error' | 'info', text: string) {
      const id = Date.now();
      setToasts((t) => [...t, { id, kind, text }]);
      setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 5000);
    },
    // El id lo fija quien llama, para que la respuesta llegue a su conversación.
    append(id: string, msg: Message, sessionId?: string) {
      setList((l) => {
        const c = l.find((x) => x.id === id) ?? { id, title: msg.text.slice(0, 60), messages: [], updatedAt: 0 };
        const next = { ...c, messages: [...c.messages, msg], sessionId: sessionId || c.sessionId, updatedAt: Date.now() };
        return [next, ...l.filter((x) => x.id !== id)].slice(0, 30);
      });
    },
  };
}

const Ctx = createContext<ReturnType<typeof useApp> | null>(null);
export const useCondo = () => use(Ctx)!;

export function Providers({ children }: { children: ReactNode }) {
  const app = useApp();
  const path = usePathname().replace(/\/$/, '') || '/';
  const router = useRouter();
  const home = homeFor(app.session?.role);
  const allowed = path === home;

  useEffect(() => { if (app.ready && !allowed) router.replace(home); }, [app.ready, allowed, home, router]);

  return (
    <Ctx value={app}>
      {app.ready && allowed && children}
      <div className="toasts"><div className="host" aria-live="polite">
        {app.toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
            <span>{t.text}</span>
            <button type="button" className="toast__x" aria-label="Cerrar notificación" onClick={() => app.dismiss(t.id)}>×</button>
          </div>
        ))}
      </div></div>
    </Ctx>
  );
}
