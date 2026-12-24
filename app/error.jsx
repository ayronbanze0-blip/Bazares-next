'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { log } from '@/lib/log';

// Erro de uma página (por exemplo, backend em baixo ou a acordar no Render): mensagem clara e "Tentar de novo".
export default function Erro({ error, reset }) {
  useEffect(() => { log.error('rota.erro', { erro: error, digest: error?.digest }); }, [error]);
  const rede = error?.networkError || /liga[cç][aã]o|network|fetch/i.test(String(error?.message || ''));
  return (
    <div className="pg-body hm" style={{ textAlign: 'center', paddingTop: 64 }} role="alert">
      <h1 className="nx-h">{rede ? 'Sem ligação ao servidor' : 'Algo correu mal'}</h1>
      <p className="nx-sub">{rede ? 'O servidor pode estar a acordar. Espere uns segundos e tente de novo.' : 'Não foi possível mostrar esta página.'}</p>
      <p style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => reset()}>Tentar de novo</button>
        <Link className="btn btn-outline" href="/">Início</Link>
      </p>
    </div>
  );
}
