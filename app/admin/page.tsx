'use client';
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { useCondo } from '@/components/providers';
import { Shell } from '@/components/shell';
import { Badge, Button, Modal, Spinner } from '@/components/ui';
import { api, ApiError } from '@/lib/api';

type Status = 'INDEXED' | 'PENDING' | 'FAILED';
type Doc = { name: string; size: number; updatedAt: string; status: Status };
type Version = { key: string; size: number; archivedAt: string };
type Job = { id: string; status: string; stats: { new: number; modified: number; deleted: number; failed: number }; failureReasons: string[] | null };

const DOCS = '/api/admin/documents';
const BADGE = { INDEXED: ['success', 'Indexado'], PENDING: ['warning', 'Pendiente'], FAILED: ['danger', 'Fallido'] } as const;
const PROGRESS: Record<string, number> = { STARTING: 20, IN_PROGRESS: 60, COMPLETE: 100, FAILED: 100, STOPPED: 100 };
const LABEL: Record<string, string> = { STARTING: 'Iniciando', IN_PROGRESS: 'Indexando', COMPLETE: 'Completado' };
const running = (j: Job | null) => !!j && ['STARTING', 'IN_PROGRESS', 'STOPPING'].includes(j.status);
const size = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);
const date = (d: string) => new Date(d).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
const ext = (f: File) => f.name.slice(f.name.lastIndexOf('.') + 1).toLowerCase();

export default function Page() {
  return <Shell><Documents /></Shell>;
}

function Documents() {
  const { session, toast } = useCondo();
  const token = session!.token;
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [versions, setVersions] = useState<{ name: string; list: Version[] | null } | null>(null);
  const [showFails, setShowFails] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const syncing = running(job);
  const fails = job?.failureReasons ?? [];

  const refresh = useCallback(() => {
    api<{ documents: Doc[] | null }>(DOCS, token)
      .then((r) => { setDocs(r.documents ?? []); setLoadError(''); })
      .catch((e: Error) => setLoadError(e.message));
  }, [token]);
  const status = useCallback((id?: string) =>
    api<{ job: Job | null }>(`/api/admin/sync/status${id ? `?jobId=${encodeURIComponent(id)}` : ''}`, token), [token]);

  // Carga inicial; retoma una sincronización en curso tras recargar.
  useEffect(() => {
    refresh();
    status().then((r) => setJob(r.job)).catch(() => {});
  }, [refresh, status]);

  // Consulta cada 2 s mientras el job siga activo; se cancela al salir.
  useEffect(() => {
    if (!job || !running(job)) return;
    const t = setTimeout(async () => {
      try {
        const next = (await status(job.id)).job;
        if (!next) return;
        setJob(next);
        if (running(next)) return;
        refresh();
        if (next.status === 'COMPLETE' && !next.stats.failed) toast('success', 'Sincronización completada');
        else toast('error', 'La sincronización terminó con documentos fallidos');
      } catch (e) {
        toast('error', (e as Error).message);
      }
    }, 2000);
    return () => clearTimeout(t);
  }, [job]); // eslint-disable-line react-hooks/exhaustive-deps

  function select(f?: File) {
    if (!f) return;
    setFile(f);
    setFileError(!['txt', 'md', 'pdf'].includes(ext(f)) ? 'Formato no permitido: usa .txt, .md o .pdf'
      : !f.size ? 'El archivo está vacío' : f.size > 5 * 1024 * 1024 ? 'El archivo supera el máximo de 5 MB' : '');
  }
  const cancel = () => { setFile(null); setFileError(''); };
  const drag = (e: DragEvent, on: boolean) => { e.preventDefault(); setDragging(on); };

  async function upload() {
    const form = new FormData();
    form.append('file', file!, file!.name);
    setUploading(true);
    try {
      const r = await api<{ name: string; replaced: boolean }>(DOCS, token, 'POST', form);
      cancel();
      toast('success', r.replaced ? `«${r.name}» reemplazó la versión anterior (archivada en histórico). Sincroniza para aplicarlo.` : `«${r.name}» subido. Sincroniza para indexarlo.`);
      refresh();
    } catch (e) {
      setFileError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function remove(name: string) {
    try {
      await api(`${DOCS}/${encodeURIComponent(name)}`, token, 'DELETE');
      toast('success', `«${name}» eliminado (archivado en histórico). Sincroniza para actualizar el asistente.`);
      refresh();
    } catch (e) {
      toast('error', (e as Error).message);
    }
    setToDelete(null);
  }

  function openVersions(name: string) {
    setVersions({ name, list: null });
    api<{ versions: Version[] | null }>(`${DOCS}/${encodeURIComponent(name)}/versions`, token)
      .then((r) => setVersions((v) => (v?.name === name ? { name, list: r.versions ?? [] } : v)))
      .catch((e: Error) => { setVersions(null); toast('error', e.message); });
  }

  async function sync() {
    setShowFails(false);
    try {
      setJob((await api<{ job: Job }>('/api/admin/sync', token, 'POST', {})).job);
    } catch (e) {
      if ((e as ApiError).status !== 409) return toast('error', (e as Error).message);
      toast('info', 'Ya hay una sincronización en curso; mostrando su progreso.');
      status().then((r) => setJob(r.job)).catch((x: Error) => toast('error', x.message));
    }
  }

  return (
    <div className="admin">
      <header className="head">
        <div className="grow">
          <h1 className="h-title">Documentos de conocimiento</h1>
          <div className="counters" aria-label="Resumen de estados">
            {(['INDEXED', 'PENDING', 'FAILED'] as const).map((s) => (
              <Badge key={s} kind={BADGE[s][0]}>{docs?.filter((d) => d.status === s).length ?? 0} {BADGE[s][1]}s</Badge>
            ))}
          </div>
        </div>
        <Button onClick={() => input.current?.click()}>+ Añadir archivo</Button>
        <input ref={input} type="file" className="sr-only" accept=".txt,.md,.pdf" aria-label="Seleccionar archivo" tabIndex={-1}
          onChange={(e) => { select(e.target.files?.[0]); e.target.value = ''; }} />
      </header>

      <div className="content">
        <div className={`drop ${dragging ? 'drop--over' : ''}`} role="button" tabIndex={0}
          onDragOver={(e) => drag(e, true)} onDragLeave={(e) => drag(e, false)}
          onDrop={(e) => { drag(e, false); select(e.dataTransfer.files[0]); }}
          onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); input.current?.click(); } }}
          aria-label="Zona para soltar archivos: arrastra un archivo .txt, .md o .pdf, o presiona Enter para elegir uno">
          {file ? (
            <div className="sel">
              <strong>Seleccionado: {file.name}</strong>
              <span className={`text-sm ${fileError ? 'bad' : ''}`}>{ext(file).toUpperCase()} • {size(file.size)} • {fileError || 'Validado • Pendiente de indexación'}</span>
              <div className="row">
                <Button disabled={!!fileError || uploading} loading={uploading} onClick={upload}>Subir documento</Button>
                <Button variant="ghost" onClick={cancel}>Cancelar</Button>
              </div>
            </div>
          ) : (
            <>
              <p><strong>Arrastra un archivo aquí</strong> o usa «+ Añadir archivo»</p>
              <p className="text-sm text-muted">.txt, .md o .pdf · máximo 5 MB · UTF-8. Si el nombre ya existe, la versión anterior pasa al histórico.</p>
            </>
          )}
        </div>

        <section className="card table-wrap" aria-label="Lista de documentos">
          {loadError ? <p className="state state--err" role="alert">{loadError} <Button variant="secondary" size="sm" onClick={refresh}>Reintentar</Button></p>
            : !docs ? <p className="state"><Spinner /> Cargando documentos…</p>
            : !docs.length ? <p className="state text-muted">Aún no hay documentos. Añade el primero.</p>
            : (
              <div className="scroll"><table>
                <thead><tr><th scope="col">Documento</th><th scope="col">Estado</th><th scope="col">Actualizado</th><th scope="col"><span className="sr-only">Acciones</span></th></tr></thead>
                <tbody>
                  {docs.map((d) => (
                    <tr key={d.name}>
                      <td><strong>{d.name}</strong><br /><span className="text-xs text-muted">{size(d.size)}</span></td>
                      <td><Badge kind={(BADGE[d.status] ?? BADGE.PENDING)[0]}>{(BADGE[d.status] ?? BADGE.PENDING)[1]}</Badge></td>
                      <td className="text-sm text-muted">{date(d.updatedAt)}</td>
                      <td className="actions">
                        <Button variant="ghost" size="sm" onClick={() => openVersions(d.name)} aria-label={`Ver versiones históricas de ${d.name}`}>Versiones</Button>
                        <Button variant="ghost" size="sm" onClick={() => setToDelete(d.name)} aria-label={`Eliminar ${d.name}`}>Eliminar</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
        </section>

        <section className="card sync" aria-label="Sincronización">
          <div className="row">
            <Button disabled={syncing} loading={syncing} onClick={sync}>Sincronizar documentos</Button>
            <span className="text-sm text-muted">Indexa los cambios en la base de conocimiento (puede tardar).</span>
          </div>
          {job && (
            <div className="status" role="status" aria-live="polite">
              <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={PROGRESS[job.status] ?? 0} aria-label="Progreso de sincronización">
                <div className={`bar__fill ${job.status === 'FAILED' ? 'bar__fill--danger' : ''}`} style={{ width: `${PROGRESS[job.status] ?? 0}%` }} />
              </div>
              <p className="text-sm">Estado: <strong>{LABEL[job.status] ?? job.status}</strong>
                {!syncing && ` · ${job.stats.new + job.stats.modified} indexados · ${job.stats.failed} fallidos · ${job.stats.deleted} eliminados`}
              </p>
              {!!fails.length && (
                <>
                  <Button variant="ghost" size="sm" aria-expanded={showFails} onClick={() => setShowFails(!showFails)}>{showFails ? 'Ocultar' : 'Ver'} documentos fallidos ({fails.length})</Button>
                  {showFails && <ul className="fails">{fails.map((r) => <li key={r}>{r}</li>)}</ul>}
                </>
              )}
            </div>
          )}
        </section>
      </div>

      {toDelete && (
        <Modal heading="Eliminar documento" onClose={() => setToDelete(null)} actions={<>
          <Button variant="secondary" onClick={() => setToDelete(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => remove(toDelete)}>Eliminar</Button>
        </>}>
          ¿Eliminar «{toDelete}»? Se archivará en el histórico y dejará de usarse en las respuestas tras sincronizar.
        </Modal>
      )}
      {versions && (
        <Modal heading={`Versiones históricas de ${versions.name}`} onClose={() => setVersions(null)}
          actions={<Button variant="secondary" onClick={() => setVersions(null)}>Cerrar</Button>}>
          {!versions.list ? <Spinner /> : !versions.list.length ? 'No hay versiones anteriores.'
            : <ul className="vers">{versions.list.map((v) => <li key={v.key}><span>{date(v.archivedAt)}</span><span className="text-xs">{size(v.size)}</span></li>)}</ul>}
        </Modal>
      )}
    </div>
  );
}
