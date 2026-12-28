'use client';
// Resumo dos últimos 30 dias de anúncios. Os dias sem registo contam como zero.
import { useState } from 'react';
import Grafico from '@/components/ecossistema/Grafico';

export default function ResumoMes({ daily }) {
  const [campo, setCampo] = useState('views');
  if (!daily?.length) return null;
  const hoje = Date.parse(new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10));
  const porDia = new Map(daily.map((x) => [x.day, x]));
  const dias = [];
  for (let t = Date.parse(daily[0].day); t <= hoje; t += 864e5) {
    const id = new Date(t).toISOString().slice(0, 10);
    dias.push({ id, nome: `${id.slice(8)}/${id.slice(5, 7)}`, v: porDia.get(id)?.[campo] || 0 });
  }
  // Compara os últimos 7 dias com os 7 anteriores, só quando há 14 dias de registo.
  const soma = (l) => l.reduce((n, p) => n + p.v, 0);
  const antes = dias.length >= 14 ? soma(dias.slice(-14, -7)) : 0;
  const variacao = antes ? Math.round((soma(dias.slice(-7)) / antes - 1) * 100) : null;
  return (
    <section className="sv-card">
      <div className="sv-topo"><h2>Resumo do mês</h2>{variacao !== null && <span className={`sv-tag sv-tag--${variacao < 0 ? 'mau' : 'bom'}`}>{variacao > 0 ? '+' : ''}{variacao}% em 7 dias</span>}</div>
      <div className="sv-chips" role="group" aria-label="Métrica">{[['views', 'Visualizações'], ['clicks', 'Cliques']].map(([k, n]) => <button key={k} type="button" aria-pressed={campo === k} onClick={() => setCampo(k)}>{n}</button>)}</div>
      <Grafico dados={dias} />
    </section>
  );
}
