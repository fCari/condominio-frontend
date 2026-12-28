import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import '@/styles/globals.scss';

export const metadata = { title: 'Condominio Los Olivos · Asistente', icons: '/favicon.svg' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="es" data-theme="light" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>;
}
