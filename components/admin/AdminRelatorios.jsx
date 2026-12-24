'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';

const Barra = ({ pct, cor }) => <div style={{ height: 6, borderRadius: 3, background: 'var(--brd)', marginTop: 3 }}><div style={{ width: `${Math.max(2, Math.min(100, pct))}%`, height: '100%', borderRadius: 3, background: cor }} /></div>;

export default function AdminRelatorios() {
  const [d, setD] = useState(null), [erro, setErro] = useState('');
  useEffect(() => { request('GET', '/admin/analytics/reports').then((r) => setD(r?.data || {})).catch((e) => { setD({}); setErro(e?.message || 'Não foi possível carregar.'); }); }, []);
  if (!d) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const vend = d.topSellers || [], prod = d.topProducts || [], cats = d.byCategory || [];
  const mv = vend[0]?.totalSales || 1, mp = prod[0]?.sales || 1;
  return (
    <>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <h2 className="nx-sec">Top vendedores</h2>
      {!vend.length ? <p className="u-caption">Sem dados.</p> : vend.map((s, i) => <div key={i} style={{ marginBottom: 8 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{i + 1}. {s.seller?.name || '—'}</span><b>{mt(s.totalSales)}</b></div><Barra pct={(s.totalSales / mv) * 100} cor="#00A3F5" /></div>)}
      <h2 className="nx-sec">Top produtos</h2>
      {!prod.length ? <p className="u-caption">Sem dados.</p> : prod.map((p, i) => <div key={p.id || i} style={{ marginBottom: 8 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ overflowWrap: 'anywhere' }}>{i + 1}. {p.name}</span><b>{p.sales || 0} un.</b></div><Barra pct={((p.sales || 0) / mp) * 100} cor="#FFA101" /></div>)}
      <h2 className="nx-sec">Por categoria</h2>
      {!cats.length ? <p className="u-caption">Sem dados.</p> : <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}><thead><tr style={{ textAlign: 'left' }}><th>Categoria</th><th>Produtos</th><th>Unidades vendidas</th></tr></thead><tbody>{cats.map((c) => <tr key={c.category} style={{ borderTop: '1px solid var(--brd)' }}><td style={{ padding: 8 }}>{c.category}</td><td>{c._count}</td><td><b>{c._sum?.sales || 0}</b></td></tr>)}</tbody></table></div>}
    </>
  );
}
