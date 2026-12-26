'use client';
import { Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Comentarios from '@/components/social/Comentarios';
import '../../comentarios.css';

function Pagina() {
  const { tipo, id } = useParams(), q = useSearchParams(), router = useRouter();
  const voltar = () => (window.history.length > 1 ? router.back() : router.push('/'));
  return (
    <div className="pg-cmts">
      <Comentarios pagina tipo={String(tipo)} id={decodeURIComponent(String(id))} minhaReaccao={Number(q.get('r')) || 0} fechar={voltar} />
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Pagina /></Suspense>;
}
