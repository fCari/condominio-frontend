import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';

export function Button({ variant = 'primary', size = 'md', loading, children, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; loading?: boolean }) {
  return (
    <button type="button" {...p} className={`ui-btn ui-btn--${variant} ui-btn--${size}`} aria-busy={loading || undefined}>
      {loading && <span className="ui-btn__spin" aria-hidden />}{children}
    </button>
  );
}

export const Badge = ({ kind, children }: { kind: 'success' | 'warning' | 'danger'; children: ReactNode }) => (
  <span className={`badge badge--${kind}`}><span className="badge__dot" aria-hidden />{children}</span>
);

export const Spinner = () => <span className="spin" role="status" aria-label="Cargando" />;

export function Modal({ heading, onClose, children, actions }: { heading: string; onClose: () => void; children: ReactNode; actions: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={heading}>
        <h2 className="h-section">{heading}</h2>
        <div className="modal__body">{children}</div>
        <div className="modal__actions">{actions}</div>
      </div>
    </>
  );
}
