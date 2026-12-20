'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { ESTADOS } from '@/lib/encomendas';
import { mt, timeAgo } from '@/lib/format';
import EstadoBadge from './EstadoBadge';
import AccoesEncomenda from './AccoesEncomenda';

// Conta única: Vendas (recebidas) | Compras (feitas).
export default function EncomendasView({ vistaInicial }) {
  const [vista, setVista] = useState(vistaInicial === 'compras' ? 'compras' : 'vendas');
  const [filtro, setFiltro] = useState('');
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const carregar = useCallback(async () => {
    try { const r = await request('GET', vista === 'vendas' ? '/orders/received' : '/orders/mine', { params: { limit: 100 } }); setLista(r?.data?.orders || []); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar as encomendas.'); setLista([]); }
  }, [vista]);
  useEffect(() => { setLista(null); carregar(); }, [carregar]);

  const papel = vista === 'vendas' ? 'vendedor' : 'comprador';
  const vis = (lista || []).filter((o) => !filtro || o.status === filtro);
  const cont = (s) => (lista || []).filter((o) => o.status === s).length;
  return (
    <>
      <div className="nx-chips" role="tablist">
        {[['vendas', 'Vendas'], ['compras', 'Compras']].map(([k, l]) => <a key={k} href="#" role="tab" aria-current={vista === k} onClick={(e) => { e.preventDefault(); setVista(k); setFiltro(''); }}>{l}</a>)}
      </div>
      <div className="nx-chips">
        <a href="#" aria-current={!filtro} onClick={(e) => { e.preventDefault(); setFiltro(''); }}>Todas</a>
        {Object.entries(ESTADOS).map(([s, l]) => <a key={s} href="#" aria-current={filtro === s} onClick={(e) => { e.preventDefault(); setFiltro(s); }}>{l}{lista && cont(s) ? ` (${cont(s)})` : ''}</a>)}
      </div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {lista === null ? <div className="nx-empty" aria-busy="true">A carregar…</div>
        : !vis.length ? <div className="nx-empty"><h3>{vista === 'vendas' ? 'Ainda sem vendas' : 'Ainda sem compras'}</h3><p>{vista === 'vendas' ? 'As encomendas dos seus clientes aparecem aqui.' : 'As suas compras aparecem aqui.'}</p>{vista === 'compras' && <Link className="btn btn-primary" href="/produtos">Ver produtos</Link>}</div>
        : <div style={{ display: 'grid', gap: 10 }}>
          {vis.map((o) => {
            const nomes = (o.items || []).map((i) => i.name || i.product?.name).filter(Boolean);
            const quem = vista === 'vendas' ? (o.buyerName || o.buyer?.name) : (o.seller?.name || o.bazar?.name);
            return (
              <div key={o.id} className="nx-loja" style={{ display: 'block' }}>
                <Link href={`/encomendas/${o.id}`} style={{ color: 'inherit', textDecoration: 'none', display: 'block' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b style={{ overflowWrap: 'anywhere' }}>{nomes[0] || 'Encomenda'}{nomes.length > 1 ? ` +${nomes.length - 1}` : ''}</b><EstadoBadge status={o.status} ordem={o} /></div>
                  <div className="u-caption">{quem ? `${quem} · ` : ''}{timeAgo(o.createdAt)}</div>
                  <div style={{ fontWeight: 700, marginTop: 4 }}>{mt(o.total)}</div>
                </Link>
                <AccoesEncomenda ordem={o} papel={papel} onMudou={carregar} />
              </div>
            );
          })}
        </div>}
    </>
  );
}
