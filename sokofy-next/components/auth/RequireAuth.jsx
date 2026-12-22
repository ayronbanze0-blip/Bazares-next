'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';

// Páginas privadas: sem sessão, vai para /entrar e volta depois ao mesmo sítio (?next=).
export default function RequireAuth({ children }) {
  const { pronto, logado } = useSession();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => { if (pronto && !logado) router.replace('/entrar?next=' + encodeURIComponent(path || '/')); }, [pronto, logado, router, path]);
  if (!pronto || !logado) return <div className="nx-wrap nx-empty" aria-busy="true">A carregar…</div>;
  return children;
}
