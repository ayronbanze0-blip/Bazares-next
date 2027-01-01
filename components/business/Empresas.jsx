'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRequest } from '@/lib/useRequest';
import { cld } from '@/lib/format';

export default function Empresas() {
  const [q, setQ] = useState(''), [provincia, setProvincia] = useState('');
  const { dados, erro, carregando, recarregar } = useRequest('/business/public', { params: { q: q || undefined, provincia: provincia || undefined } });
  const lista = dados?.empresas || [];
  return (
    <div className="pg-body">
      <h1>Empresas</h1>
      <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome ou categoria" aria-label="Pesquisar empresas" />
      <input className="input" value={provincia} onChange={(e) => setProvincia(e.target.value)} placeholder="Província" aria-label="Filtrar por província" />
      {erro && <p className="alert a-err" role="alert">{erro} <button type="button" className="btn btn-outline" onClick={recarregar}>Tentar novamente</button></p>}
      {carregando ? <div className="empty" aria-busy="true">A carregar…</div> : !erro && !lista.length ? <div className="empty"><h3>Nenhuma empresa encontrada</h3></div> : lista.map((e) => (
        <Link key={e.ownerId} href={`/empresas/${e.ownerId}`} className="person-row">
          {e.logoUrl ? <img className="nx-av" src={cld(e.logoUrl, 96)} alt="" width="40" height="40" /> : <span className="nx-av" aria-hidden="true">{e.nome.charAt(0).toUpperCase()}</span>}
          <span className="u-flex1-min0"><b>{e.nome}</b><br /><small className="u-caption">{[e.categoria, e.provincia].filter(Boolean).join(' · ')}</small></span>
        </Link>
      ))}
    </div>
  );
}
