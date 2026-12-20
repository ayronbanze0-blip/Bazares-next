'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import { definirUtilizadorFila, descarregar, limparFila, registarTipo } from '@/lib/fila-acoes';
import { definirUtilizadorCache, limparTudo } from '@/lib/cache-offline';
import { definirUtilizadorAnalytics, iniciarEnvio, paginaVista } from '@/lib/analytics';

// Liga ao utilizador actual: fila de acções, cache offline e analytics. Ao terminar a sessão apaga o que for privado (fila e cache).
registarTipo('react', ({ tipo, id, value }) => request('POST', `/feed/${tipo}/${encodeURIComponent(id)}/react`, { body: { value } }));
registarTipo('favorite', ({ productId }) => request('POST', `/products/${encodeURIComponent(productId)}/favorite`));

export default function OfflineInit() {
  const { pronto, logado, user } = useSession();
  const caminho = usePathname();
  useEffect(() => {
    if (!pronto) return;
    if (logado && user?.id) { definirUtilizadorFila(user.id); definirUtilizadorCache(user.id); definirUtilizadorAnalytics(user); descarregar(); }
    else { definirUtilizadorFila(null); definirUtilizadorCache(null); definirUtilizadorAnalytics(null); limparFila(); limparTudo(); }
  }, [pronto, logado, user]);
  useEffect(() => {
    const flush = () => descarregar();
    const vis = () => { if (document.visibilityState === 'visible') flush(); };
    addEventListener('online', flush); document.addEventListener('visibilitychange', vis);
    const parar = iniciarEnvio();
    return () => { removeEventListener('online', flush); document.removeEventListener('visibilitychange', vis); parar(); };
  }, []);
  useEffect(() => { if (pronto && caminho) paginaVista(caminho); }, [pronto, caminho]);
  return null;
}
