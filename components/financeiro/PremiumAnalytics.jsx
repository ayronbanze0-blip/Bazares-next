'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import Icone from '@/components/Icone';

// Analytics avançado (GET /premium/analytics): vendas dos últimos 30 dias, receita, cliques no WhatsApp, top produtos e CSV.
// Sem dados ou sem loja, não mostra nada (como o vanilla).
const csv = (v) => { const t = String(v ?? ''); return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export default function PremiumAnalytics() {
  const [d, setD] = useState(null);
  useEffect(() => { let v = true; request('GET', '/premium/analytics').then((r) => v && setD(r?.data || false)).catch(() => v && setD(false)); return () => { v = false; }; }, []);
  if (!d) return d === null ? <div className="card" aria-busy="true"><div style={{ textAlign: 'center', padding: 20 }}><span className="spinner spinner-dark" /></div></div> : null;
  const dias = d.salesByDay || [], max = Math.max(...dias.map((x) => Number(x.total) || 0), 1);
  function exportar() {
    const linhas = ['Data,Total (MT)', ...dias.map((x) => `${csv(x.date)},${csv(x.total)}`)].join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + linhas], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `sokofy-vendas-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <div className="card reveal u-mb-22">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <h4 className="u-mb-4"><Icone n="pulse" s={16} w={2} /> Vendas — últimos 30 dias</h4>
            <p style={{ fontSize: 12, color: 'var(--t3)', marginBottom: 6 }}>{d.totalOrders30d ?? 0} encomendas · {mt(d.totalRevenue30d ?? 0)} em receita · {d.whatsappClicks || 0} cliques em &quot;Contactar via WhatsApp&quot;</p>
          </div>
          <button type="button" className="btn btn-ghost btn-xs" onClick={exportar} title="Exportar relatório para CSV"><Icone n="download" s={14} w={2} /> CSV</button>
        </div>
        {dias.length ? <div className="prem-bar-row" role="img" aria-label={`Vendas por dia, máximo ${mt(max)}`}>{dias.map((x) => <div key={x.date} className="prem-bar" style={{ height: Math.max(4, Math.round(((Number(x.total) || 0) / max) * 90)) }} title={`${x.date}: ${mt(x.total)}`} />)}</div>
          : <p style={{ fontSize: 13, color: 'var(--t3)', padding: '16px 0' }}>Ainda sem vendas neste período.</p>}
      </div>
      <div className="card reveal">
        <h4 className="u-mb-14"><Icone n="box" s={16} w={2} /> Top produtos</h4>
        {d.topProducts?.length ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{d.topProducts.map((p, i) => (
          <div key={p.id || i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}><span style={{ width: 20, color: 'var(--t3)', fontWeight: 700 }}>{i + 1}</span><span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span><span style={{ color: 'var(--t3)', fontSize: 12 }}>{p.sales} vendas</span></div>
        ))}</div> : <p style={{ fontSize: 13, color: 'var(--t3)' }}>Sem dados de produtos ainda.</p>}
      </div>
    </>
  );
}
