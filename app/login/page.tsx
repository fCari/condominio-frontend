'use client';
import { useState } from 'react';
import { useCondo } from '@/components/providers';
import { post, type Session } from '@/lib/api';

export default function Login() {
  const { login } = useCondo();
  const [username, setUser] = useState('');
  const [password, setPass] = useState('');
  const [error, submit, loading] = useLogin(() => post<Session>('/api/auth/login', { username: username.trim(), password }).then(login));

  return (
    <div className="login"><main className="wrap">
      <form className="card box" onSubmit={(e) => { e.preventDefault(); submit(); }} aria-labelledby="t">
        <div className="brand"><span className="logo" aria-hidden>C</span><span>Condominio Los Olivos</span></div>
        <h1 id="t" className="h-title">Iniciar sesión</h1>
        <p className="text-muted text-sm">Accede como residente o como administración.</p>
        <label className="field"><span>Usuario</span><input value={username} onChange={(e) => setUser(e.target.value)} autoComplete="username" required autoFocus /></label>
        <label className="field"><span>Contraseña</span><input type="password" value={password} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="ui-btn ui-btn--primary ui-btn--md" aria-busy={loading} disabled={loading || !username || !password}>
          {loading && <span className="ui-btn__spin" aria-hidden />}Entrar
        </button>
      </form>
    </main></div>
  );
}

function useLogin(run: () => Promise<void>) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = () => {
    setLoading(true);
    setError('');
    run().catch((e: Error) => { setError(e.message); setLoading(false); });
  };
  return [error, submit, loading] as const;
}
