'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { request } from '@/lib/api';

// Barra inferior do mockup: Início · Pesquisar · Notificações · Perfil.
export default function BarraBaixo({ caminho }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    request('GET', '/notifications', { params: { unreadOnly: 'true', limit: 50 } })
      .then((r) => setN(Number(r?.data?.unreadCount ?? r?.data?.notifications?.length) || 0)).catch(() => {});
  }, [caminho]);
  const activo = caminho === '/perfil' ? 'perfil' : 'inicio';
  return (
    <nav className="bottom-nav mk-nav" aria-label="Navegação principal">
      {[['inicio', '/', 'home', 'Início'], ['pesquisar', '/pesquisa', 'search', 'Pesquisar'], ['notif', '/notificacoes', 'bell', 'Notificações'], ['perfil', '/perfil', 'user', 'Perfil']].map(([k, href, ico, t]) => (
        <Link key={k} href={href} className={`bn-item${activo === k ? ' active' : ''}`} aria-current={activo === k ? 'page' : undefined}>
          {k === 'notif' && n > 0 && <span className="badge-dot">{n > 99 ? '99+' : n}</span>}
          <Icone n={ico} s={21} /><span>{t}</span>
        </Link>
      ))}
    </nav>
  );
}
