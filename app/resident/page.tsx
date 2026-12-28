'use client';
import { useEffect, useRef, useState } from 'react';
import { useCondo } from '@/components/providers';
import { Shell } from '@/components/shell';
import { post, type Source } from '@/lib/api';

const EMERGENCY = /(sismo|temblor|terremoto|incendio|fuego|humo|fuga|gas|emergencia|evacu|herid|desmay)/i;
const SUGGESTIONS = ['¿Puedo mudarme el domingo?', '¿Hasta qué hora puedo hacer reparaciones?', '¿Qué hacer ante un sismo?'];
const hour = (t: number) => new Date(t).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

export default function Page() {
  return <Shell><Chat /></Shell>;
}

function Chat() {
  const app = useCondo();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<{ id: string; q: string } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const count = app.active?.messages.length;

  useEffect(() => { scroller.current?.scrollTo(0, scroller.current.scrollHeight); }, [count, loading]);

  async function ask(id: string, q: string) {
    setLoading(true);
    setFailed(null);
    try {
      const r = await post<{ answer: string; sources: Source[] | null; sessionId: string }>(
        '/api/chat', { question: q, sessionId: app.list.find((c) => c.id === id)?.sessionId ?? '' }, app.session!.token);
      const sources = r.sources ?? [];
      const kind = !sources.length && /no tengo informaci[oó]n/i.test(r.answer) ? 'noinfo' : EMERGENCY.test(q) ? 'emergency' : 'normal';
      app.append(id, { id: crypto.randomUUID(), role: 'assistant', text: r.answer, time: Date.now(), sources, kind }, r.sessionId);
    } catch (e) {
      setFailed({ id, q });
      app.toast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function send(text = question) {
    const q = text.trim();
    if (!q || loading) return;
    const id = app.activeId ?? crypto.randomUUID();
    setQuestion('');
    app.setActiveId(id);
    app.append(id, { id: crypto.randomUUID(), role: 'user', text: q, time: Date.now() });
    ask(id, q);
  }

  const copy = (t: string) => navigator.clipboard?.writeText(t).then(
    () => app.toast('success', 'Respuesta copiada'), () => app.toast('error', 'No se pudo copiar'));

  return (
    <div className="chat">
      <header className="head"><h1 className="h-section">Asistente del condominio</h1></header>
      <div className="body" ref={scroller} role="log" aria-live="polite" aria-label="Conversación">
        {!app.active ? (
          <section className="empty">
            <span className="empty__icon" aria-hidden>C</span>
            <h2 className="h-title">¿En qué podemos ayudarte?</h2>
            <p className="text-muted">Respondemos con base en los documentos oficiales de la comunidad.</p>
            <div className="suggest" role="list" aria-label="Sugerencias">
              {SUGGESTIONS.map((s) => <button key={s} type="button" role="listitem" className="card card--interactive suggest__item" onClick={() => send(s)}>{s}</button>)}
            </div>
          </section>
        ) : app.active.messages.map((m) => (
          <article key={m.id} className={`msg msg--${m.role}`}>
            <div className={`bubble bubble--${m.role} ${m.kind === 'emergency' ? 'bubble--emergency' : ''} ${m.kind === 'noinfo' ? 'bubble--noinfo' : ''}`}>
              {m.kind === 'emergency' && <strong className="bubble__tag">Protocolo de emergencia</strong>}
              <p>{m.text}</p>
            </div>
            {m.role === 'assistant' ? (
              <>
                {!!m.sources?.length && (
                  <div className="sources">
                    {m.sources.map((s) => <span key={s.file} className="chip" title={s.snippet} tabIndex={0}><span className="chip__label">Fuente:</span> {s.file}</span>)}
                  </div>
                )}
                <div className="meta">
                  <button type="button" className="meta__btn" onClick={() => copy(m.text)} aria-label="Copiar respuesta">⧉ Copiar</button>
                  <span className="text-xs text-muted">{hour(m.time)}</span>
                </div>
              </>
            ) : <span className="text-xs text-muted meta">{hour(m.time)}</span>}
          </article>
        ))}
        {loading && (
          <div className="msg msg--assistant" role="status">
            <div className="bubble bubble--assistant skeleton"><span className="dots" aria-hidden><i /><i /><i /></span> Consultando documentos…</div>
          </div>
        )}
        {failed && failed.id === app.activeId && (
          <div className="card error" role="alert">
            <span>No pudimos obtener la respuesta a «{failed.q}».</span>
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => ask(failed.id, failed.q)}>Reintentar</button>
          </div>
        )}
      </div>
      <form className="composer card" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label className="sr-only" htmlFor="q">Escribe tu pregunta</label>
        <textarea id="q" rows={1} maxLength={1000} placeholder="Escribe tu pregunta…" value={question} disabled={loading}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button type="submit" className="ui-btn ui-btn--primary ui-btn--md" disabled={loading || !question.trim()} aria-label="Enviar pregunta">Enviar</button>
      </form>
    </div>
  );
}
