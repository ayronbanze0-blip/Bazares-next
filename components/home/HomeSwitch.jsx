'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import HomeLogada from './HomeLogada';

// Visitante vê a landing (já no HTML do servidor, para SEO). Com sessão, troca pela home da conta.
// O atributo data-sessao (layout.jsx) esconde a landing enquanto a sessão guardada é confirmada, para não piscar.
export default function HomeSwitch({ landing, secoes }) {
  const { pronto, logado, user } = useSession();
  const router = useRouter();

  useEffect(() => { if (pronto && !logado) delete document.documentElement.dataset.sessao; }, [pronto, logado]);
  useEffect(() => { if (pronto && logado && user?.role === 'ADMIN') router.replace('/admin'); }, [pronto, logado, user, router]);

  if (pronto && logado) return <HomeLogada user={user}>{secoes}</HomeLogada>;
  return (
    <>
      {landing}
      <div className="nx-home-sk nx-home-logada" aria-hidden="true">
        <div className="nx-sk" style={{ height: 84, borderRadius: 16 }} />
        <div className="nx-sk" style={{ height: 112, borderRadius: 16 }} />
        <div className="nx-sk" style={{ height: 220, borderRadius: 16 }} />
      </div>
    </>
  );
}
