export type Role = 'resident' | 'admin';
export type Session = { token: string; role: Role; username: string };
export type Source = { file: string; snippet: string };
export type Message = { id: string; role: 'user' | 'assistant'; text: string; time: number; sources?: Source[]; kind?: 'normal' | 'noinfo' | 'emergency' };
export type Conversation = { id: string; title: string; sessionId?: string; messages: Message[]; updatedAt: number };

export const homeFor = (role?: Role) => (role === 'admin' ? '/admin' : role === 'resident' ? '/resident' : '/login');

export class ApiError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

export async function api<T>(url: string, token?: string, method = 'GET', body?: unknown): Promise<T> {
  const json = body !== undefined && !(body instanceof FormData);
  const res = await fetch(url, {
    method,
    headers: { ...(json && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: json ? JSON.stringify(body) : (body as FormData | undefined),
  }).catch(() => { throw new ApiError('No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.'); });
  const data = await res.text().then((x) => JSON.parse(x)).catch(() => null);
  if (res.ok) return data as T;
  if (res.status === 401 && token) window.dispatchEvent(new Event('expired'));
  throw new ApiError(data?.error?.message ?? (res.status === 429 ? 'Demasiadas solicitudes. Espera un momento.'
    : res.status === 504 ? 'El asistente tardó demasiado en responder.'
    : res.status >= 500 ? 'Error del servidor. Inténtalo nuevamente.' : 'Ocurrió un error inesperado'), res.status);
}

export const post = <T,>(url: string, body: unknown, token?: string) => api<T>(url, token, 'POST', body);
