'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useCondo } from './providers';

export function Shell({ children }: { children: ReactNode }) {
  const app = useCondo();
  const [open, setOpen] = useState(false);
  const admin = app.session?.role === 'admin';
  const pick = (id: string | null) => { app.setActiveId(id); setOpen(false); };

  return (
    <div className="shell">
      <button type="button" className="shell__burger" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(true)}>☰</button>
      {open && <div className="shell__overlay" onClick={() => setOpen(false)} aria-hidden />}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Navegación principal">
        <div className="sidebar__brand"><span className="sidebar__logo" aria-hidden>C</span><span className="sidebar__name">Condominio Los Olivos</span></div>
        <span className="sidebar__role">{admin ? 'ADMINISTRACIÓN' : 'RESIDENTE'}</span>
        {admin ? (
          <nav className="sidebar__nav" aria-label="Administración"><Link href="/admin" className="is-active" onClick={() => setOpen(false)}>Documentos de conocimiento</Link></nav>
        ) : (
          <>
            <button type="button" className="sidebar__new" onClick={() => pick(null)}>+ Nueva consulta</button>
            <h2 className="eyebrow sidebar__title">Historial de consultas</h2>
            <ul className="sidebar__history">
              {app.list.map((c) => (
                <li key={c.id}><button type="button" className={`hist ${c.id === app.activeId ? 'hist--active' : ''}`} aria-current={c.id === app.activeId || undefined} onClick={() => pick(c.id)}>{c.title}</button></li>
              ))}
              {!app.list.length && <li className="sidebar__empty">Aún no hay consultas.</li>}
            </ul>
          </>
        )}
        <div className="sidebar__footer">
          <span className="avatar" aria-hidden>{app.session?.username.slice(0, 2).toUpperCase()}</span>
          <span className="grow sidebar__user">{app.session?.username}</span>
          <button type="button" className="icon-btn" onClick={app.toggleTheme} aria-label={app.theme === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'}>{app.theme === 'light' ? '☾' : '☀'}</button>
          <button type="button" className="icon-btn" onClick={() => app.login(null)} aria-label="Cerrar sesión">⎋</button>
        </div>
      </aside>
      <main className="main panel" id="main">{children}</main>
    </div>
  );
}
