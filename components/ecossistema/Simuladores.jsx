'use client';
import { useState } from 'react';
import { mt } from '@/lib/format';
import { receita, estimativa } from '@/lib/simuladores';
import { Campo } from '@/components/servicos/Base';

const Linhas = ({ itens }) => itens.map(([t, v]) => <div key={t} className="mk-fila"><span className="mk-sub mk-cresce">{t}</span><b>{v}</b></div>);

export function SimuladorReceita({ taxa }) {
  const [n, setN] = useState(''), [p, setP] = useState('');
  const r = receita(n, p, taxa);
  return (
    <details className="sv-card">
      <summary><b>Simulador de receita</b></summary>
      <Campo rotulo="Número de bilhetes" type="number" inputMode="numeric" min="0" value={n} onChange={(e) => setN(e.target.value)} />
      <Campo rotulo="Preço por bilhete (MT)" type="number" inputMode="decimal" min="0" value={p} onChange={(e) => setP(e.target.value)} />
      <Linhas itens={[['Receita bruta', mt(r.bruta)], [`Comissão Sokofy (${taxa || 0}%)`, mt(r.comissao)], ['Líquido estimado', mt(r.liquida)]]} />
    </details>
  );
}

export function ContasEvento({ e, taxa }) {
  if (e.status === 'CANCELADO' || !Number(e.price)) return null;
  const r = receita(e.sold, e.price, taxa);
  return (
    <details>
      <summary className="sv-meta">Contas do evento</summary>
      <Linhas itens={[['Vendas brutas', mt(r.bruta)], ['Comissão estimada', mt(r.comissao)], [e.status === 'LIQUIDADO' ? 'Repasse (estimativa)' : 'Por repassar (estimativa)', mt(r.liquida)]]} />
    </details>
  );
}

export function EstimativaAnuncio({ campanhas, total }) {
  const r = estimativa(campanhas, total);
  if (!r) return <small className="sv-meta">Ainda sem histórico suficiente para estimar o alcance deste orçamento.</small>;
  return (<>
    <Linhas itens={[['Visualizações estimadas', r.vistas], ['Cliques estimados', r.cliques]]} />
    <small className="sv-meta">Média de {r.base} campanha(s) sua(s) já terminada(s). Não é uma garantia.</small>
  </>);
}

export function CompararCampanhas({ campanhas }) {
  const l = (campanhas || []).filter((x) => Number(x.views) > 0).map((x) => ({ ...x, ctr: (Number(x.clicks) || 0) / x.views * 100 })).sort((a, b) => b.ctr - a.ctr);
  if (l.length < 2) return null;
  return (
    <details className="sv-card">
      <summary><b>Comparar campanhas</b></summary>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', whiteSpace: 'nowrap', textAlign: 'left' }}>
          <thead><tr>{['Campanha', 'CTR', 'Cliques', 'Visualizações', 'Investido', 'Por clique'].map((t) => <th key={t} style={{ padding: 6 }}>{t}</th>)}</tr></thead>
          <tbody>{l.map((x) => <tr key={x.id}>{[x.title, `${x.ctr.toFixed(1)}%`, x.clicks || 0, x.views, mt(x.paid), x.clicks ? mt(Math.round(x.paid / x.clicks * 100) / 100) : '—'].map((v, i) => <td key={i} style={{ padding: 6 }}>{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
