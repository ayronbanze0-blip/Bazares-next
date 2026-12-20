'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { request } from '@/lib/api';
import { cld, mt } from '@/lib/format';

function Inner() {
  const ids = (useSearchParams().get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4);
  const [ps, setPs] = useState(null);
  useEffect(() => {
    if (!ids.length) return setPs([]);
    Promise.all(ids.map((id) => request('GET', `/products/${encodeURIComponent(id)}`).then((r) => r?.data?.product || null).catch(() => null))).then((l) => setPs(l.filter(Boolean)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')]);
  if (ps === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  if (ps.length < 2) return <div className="nx-empty"><h3>Escolha pelo menos 2 produtos</h3><p>Abra <code>/comparar?ids=ID1,ID2</code>.</p><Link className="btn btn-primary" href="/produtos">Ver produtos</Link></div>;
  const menor = Math.min(...ps.map((p) => Number(p.price) || Infinity));
  const melhorNota = Math.max(...ps.map((p) => Number(p.rating) || 0));
  const linhas = [['Preço', (p) => <b style={Number(p.price) === menor ? { color: 'var(--ok, #0a8f4e)' } : undefined}>{mt(p.price)}{Number(p.price) === menor && ps.length > 1 ? ' · mais barato' : ''}</b>], ['Loja', (p) => p.bazar?.name || '—'], ['Categoria', (p) => p.category || '—'], ['Stock', (p) => (Number(p.stock) > 0 ? `${p.stock} un.` : 'Esgotado')], ['Avaliação', (p) => (p.ratingCount ? <span style={Number(p.rating) === melhorNota ? { fontWeight: 700 } : undefined}>{Number(p.rating).toFixed(1)} ({p.ratingCount}){Number(p.rating) === melhorNota ? ' ★' : ''}</span> : 'Sem avaliações')], ['Vendedor', (p) => (p.bazar?.seller?.verifiedSeller || p.bazar?.verified ? '✓ Verificado' : '—')], ['Local', (p) => p.location || '—']];
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', minWidth: 120 * ps.length + 100, borderCollapse: 'collapse' }}>
        <thead><tr><th />{ps.map((p) => <th key={p.id} style={{ padding: 8, verticalAlign: 'top' }}><Link href={`/produto/${p.slug || p.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>{p.images?.[0]?.url && <img src={cld(p.images[0].url, 240)} alt="" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 12 }} />}<div style={{ fontSize: 13 }}>{p.name}</div></Link></th>)}</tr></thead>
        <tbody>{linhas.map(([l, f]) => <tr key={l} style={{ borderTop: '1px solid var(--brd)' }}><th style={{ textAlign: 'left', padding: 8, fontSize: 12 }}>{l}</th>{ps.map((p) => <td key={p.id} style={{ padding: 8, fontSize: 13 }}>{f(p)}</td>)}</tr>)}<tr style={{ borderTop: '1px solid var(--brd)' }}><th />{ps.map((p) => <td key={p.id} style={{ padding: 8 }}><Link className="btn btn-primary" href={`/produto/${p.slug || p.id}`}>Ver produto</Link></td>)}</tr></tbody>
      </table>
    </div>
  );
}
export default function CompararView() { return <Suspense fallback={<div className="nx-empty" aria-busy="true">A carregar…</div>}><Inner /></Suspense>; }
