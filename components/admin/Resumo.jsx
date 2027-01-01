'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';

const n = (v) => Number(v || 0).toLocaleString('pt-MZ');
const mt = (v) => `${n(v)} MT`;
const ler = (url, params) => request('GET', url, { params }).then((r) => r?.data ?? null).catch(() => null);

export default function Resumo() {
  const [d, setD] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(async () => {
    setOcupado(true);
    const [geral, carteira, disputas, registos] = await Promise.all([
      ler('/admin/overview'), ler('/wallet/admin/overview'), ler('/admin/disputes', { limit: 1 }), ler('/admin/audit-logs', { limit: 5 })
    ]);
    setD({ geral, carteira, disputas, registos, hora: new Date() });
    setOcupado(false);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  if (!d) return <div className="empty" aria-busy="true">A carregar…</div>;

  const g = d.geral, c = d.carteira;
  // null = não foi possível ler; nunca mostrar como zero
  const filas = [
    ['Levantamentos por pagar', c?.pendingWithdrawals?.count, c?.pendingWithdrawals && mt(c.pendingWithdrawals.amount), '/admin/carteiras'],
    ['Depósitos por confirmar', c?.pendingDeposits?.count, c?.pendingDeposits && mt(c.pendingDeposits.amount), '/admin/carteiras'],
    ['Disputas abertas', d.disputas?.meta?.total, 'Compradores à espera', '/admin/disputas'],
    ['Denúncias pendentes', g?.pendingReports, 'Moderação', '/admin/denuncias']
  ];
  const falhou = !g || !c || !d.disputas || !d.registos;
  const estados = (g?.ordersByStatus || []).map((e) => [e.status, typeof e._count === 'number' ? e._count : e._count?._all || 0]);
  const maior = Math.max(1, ...estados.map((e) => e[1]));
  const bloco = (titulo, itens) => (
    <section><h2 className="adm-h">{titulo}</h2><div className="adm-grid">{itens.map(([l, v]) => <div key={l} className="adm-card"><span className="u-caption">{l}</span><b>{v}</b></div>)}</div></section>
  );

  return (
    <>
      <div className="adm-topo">
        <span className="u-caption">Actualizado às {d.hora.toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' })}</span>
        <button type="button" className="adm-btn" onClick={carregar} disabled={ocupado}>{ocupado ? 'A actualizar…' : 'Actualizar'}</button>
      </div>
      {falhou && <p className="alert a-err" role="alert">Alguns dados não foram carregados. Toque em Actualizar.</p>}

      <section><h2 className="adm-h">A precisar de si</h2><div className="adm-fila">
        {filas.map(([l, v, nota, s]) => <Link key={l} href={s} className={`adm-card${v > 0 ? ' adm-urg' : ''}`}><span className="u-caption">{l}</span><b>{v == null ? '—' : n(v)}</b><span className="u-caption">{nota || 'Sem leitura'}</span></Link>)}
      </div></section>

      {g && bloco('Negócio', [['Vendas entregues', mt(g.totalSalesVolume)], ['Comissões geradas', mt(g.totalFeesGenerated)], ['Saldo nas carteiras', c ? mt(c.totalBalance) : '—'], ['Encomendas', n(g.orders)]])}
      {estados.length > 0 && <section><h2 className="adm-h">Encomendas por estado</h2><div className="adm-card">
        {estados.map(([e, v]) => <div key={e} className="adm-barra"><span className="u-caption">{e.replace(/_/g, ' ').toLowerCase()}</span><i><s style={{ width: `${(v / maior) * 100}%` }} /></i><span>{n(v)}</span></div>)}
      </div></section>}
      {g && bloco('Grupo', [['Compradores', n(g.buyers)], ['Vendedores', n(g.sellers)], ['Bazares', n(g.bazars)], ['Produtos', n(g.products)], ['Revendedores', `${n(g.revendedores)} / ${n(g.revendedoresMax)}`]])}

      {d.registos?.logs?.length > 0 && <section><h2 className="adm-h">Actividade recente</h2><div className="adm-card">
        {d.registos.logs.map((r) => <div key={r.id} className="adm-topo"><span>{String(r.action || '').replace(/_/g, ' ').toLowerCase()}</span><span className="u-caption">{new Date(r.createdAt).toLocaleString('pt-MZ')}</span></div>)}
        <Link href="/admin/logs">Ver todos os registos</Link>
      </div></section>}
    </>
  );
}
