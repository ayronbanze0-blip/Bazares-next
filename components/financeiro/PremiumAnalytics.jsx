'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';

// Analytics avançado (GET /premium/analytics): vendas dos últimos 30 dias, receita, cliques no WhatsApp, top produtos e CSV.
// Sem dados ou sem loja, não mostra nada (como o vanilla).
const csv = (v) => { const t = String(v ?? ''); return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export default function PremiumAnalytics() {
  const [d, setD] = useState(null);
  useEffect(() => { let v = true; request('GET', '/premium/analytics').then((r) => v && setD(r?.data || false)).catch(() => v && setD(false)); return () => { v = false; }; }, []);
  if (!d) return d === null ? <div className="nx-empty" aria-busy="true">A carregar analytics…</div> : null;
  const dias = d.salesByDay || [], max = Math.max(...dias.map((x) => Number(x.total) || 0), 1);
  function exportar() {
    const linhas = ['Data,Total (MT)', ...dias.map((x) => `${csv(x.date)},${csv(x.total)}`)].join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + linhas], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `sokofy-vendas-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <h2 className="nx-sec">Vendas — últimos 30 dias</h2>
      <p className="u-caption">{d.totalOrders30d ?? 0} encomendas · {mt(d.totalRevenue30d ?? 0)} em receita · {d.whatsappClicks || 0} cliques em WhatsApp</p>
      {dias.length ? <div role="img" aria-label={`Vendas por dia, máximo ${mt(max)}`} style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 96 }}>{dias.map((x) => <div key={x.date} title={`${x.date}: ${mt(x.total)}`} style={{ flex: 1, minWidth: 2, height: Math.max(4, Math.round(((Number(x.total) || 0) / max) * 90)), background: 'var(--b-500,#00B4FF)', borderRadius: 2 }} />)}</div> : <p className="u-caption">Ainda sem vendas neste período.</p>}
      {dias.length > 0 && <p><button type="button" className="btn btn-outline" onClick={exportar}>Exportar CSV</button></p>}
      <h2 className="nx-sec">Top produtos</h2>
      {d.topProducts?.length ? d.topProducts.map((p, i) => <div key={p.id || i} className="nx-lin"><span>{i + 1}. {p.name}</span><b>{p.sales} vendas</b></div>) : <p className="u-caption">Sem dados de produtos ainda.</p>}
    </>
  );
}
