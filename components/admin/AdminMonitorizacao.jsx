'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { dataLonga } from '@/lib/dinheiro';
import Camada from '@/components/ui/Camada';

const HORAS = [[1, '1 h'], [6, '6 h'], [24, '24 h'], [72, '3 dias'], [168, '7 dias']];
const FILTROS = [['all', 'Todas'], ['api_error', 'Falhas'], ['api_slow', 'Lentas']];

// Monitorização de atividade suspeita e saúde da API: erros do cliente, chamadas falhadas ou lentas, rotas mais afetadas.
function Ocorrencias({ filtro, horas, fechar }) {
  const [pg, setPg] = useState(1), [d, setD] = useState(null), [erro, setErro] = useState('');
  useEffect(() => {
    setD(null);
    request('GET', '/analytics/events', { params: { event: filtro.event, path: filtro.path || undefined, method: filtro.method || undefined, hours: horas, page: pg, limit: 20 } })
      .then((r) => setD(r?.data || {})).catch((e) => { setD({}); setErro(e?.message || 'Não foi possível carregar.'); });
  }, [filtro, horas, pg]);
  const ev = d?.events || [], pages = d?.meta?.pages || 1;
  return (
    <Camada variante="sheet" grande titulo={filtro.event === 'client_error' ? 'Erros no cliente' : `${filtro.method || ''} ${filtro.path || ''}`} fechar={fechar}>
        {erro && <p className="alert a-err" role="alert">{erro}</p>}
        {d === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !ev.length ? <div className="nx-empty"><h3>Sem ocorrências neste período.</h3></div> : ev.map((e, i) => {
          const p = e.properties || {};
          return <div key={i} className="nx-lin" style={{ alignItems: 'start' }}><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            {e.event === 'client_error' ? <><b>{p.message || '—'}</b><br /><small className="u-caption">{p.context}</small>{p.stack && <pre style={{ fontSize: 11, whiteSpace: 'pre-wrap', margin: '4px 0 0' }}>{String(p.stack).slice(0, 600)}</pre>}</>
              : <><b>{p.method} {p.path}</b>{e.event === 'api_error' && <> → {String(p.status ?? 'sem resposta')}</>} <small className="u-caption">{p.duration_ms != null ? `${p.duration_ms}ms` : ''}</small></>}
            <br /><small className="u-caption">{dataLonga(e.timestamp)} · {e.user_id || 'anónimo'}</small></span></div>;
        })}
        {pages > 1 && <p style={{ textAlign: 'center' }}><button className="btn btn-outline" disabled={pg <= 1} onClick={() => setPg(pg - 1)}>‹</button> {pg}/{pages} <button className="btn btn-outline" disabled={pg >= pages} onClick={() => setPg(pg + 1)}>›</button></p>}
    </Camada>
  );
}

export default function AdminMonitorizacao() {
  const [horas, setHoras] = useState(24), [tot, setTot] = useState(null), [rotas, setRotas] = useState(null), [erro, setErro] = useState(''), [filtro, setFiltro] = useState('all'), [q, setQ] = useState(''), [ord, setOrd] = useState({ k: 'count', d: 'desc' }), [drill, setDrill] = useState(null), [quando, setQuando] = useState('');
  const ler = useCallback(async (silencio) => {
    try {
      const [s, r] = await Promise.all([request('GET', '/analytics/summary', { params: { hours: horas } }), request('GET', '/analytics/routes-health', { params: { hours: horas } })]);
      setTot(Object.fromEntries((s?.data?.totals || []).map((t) => [t.event, t.count]))); setRotas(r?.data?.routes || []); setErro(''); setQuando(new Date().toLocaleTimeString('pt-MZ'));
    } catch (e) { if (!silencio) { setErro(e?.message || 'Não foi possível carregar.'); setTot((x) => x || {}); setRotas((x) => x || []); } }
  }, [horas]);
  useEffect(() => { setTot(null); setRotas(null); ler(false); const t = setInterval(() => !document.hidden && ler(true), 60000); return () => clearInterval(t); }, [ler]);
  const linhas = (rotas || []).filter((r) => (filtro === 'all' || r.event === filtro) && (!q.trim() || `${r.method} ${r.path}`.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => { const v = (r) => (ord.k === 'count' ? r.count || 0 : ord.k === 'users' ? r.affected_users || 0 : r.avg_duration_ms ?? -1); return (v(a) - v(b)) * (ord.d === 'desc' ? -1 : 1); });
  const ordenar = (k) => setOrd((o) => ({ k, d: o.k === k && o.d === 'desc' ? 'asc' : 'desc' }));
  const seta = (k) => (ord.k === k ? (ord.d === 'desc' ? ' ↓' : ' ↑') : '');
  function csv() {
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const t = ['metodo,rota,tipo,ocorrencias,utilizadores_afetados,duracao_media_ms', ...linhas.map((r) => [r.method || '', r.path || '', r.event === 'api_error' ? 'falha' : 'lenta', r.count, r.affected_users, r.avg_duration_ms ?? ''].map(esc).join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv;charset=utf-8' })); a.download = `sokofy-monitorizacao-${horas}h-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const Card = ({ l, v, ab }) => <button type="button" disabled={!ab} onClick={ab} className="nx-loja" style={{ display: 'block', textAlign: 'center', cursor: ab ? 'pointer' : 'default', color: 'inherit', font: 'inherit' }}><div style={{ fontSize: 24, fontWeight: 800 }}>{(v || 0).toLocaleString('pt-PT')}</div><div className="u-caption">{l}</div></button>;
  return (
    <>
      <div className="nx-chips" role="list">{HORAS.map(([h, t]) => <a key={h} href="#" role="listitem" aria-current={horas === h} onClick={(e) => { e.preventDefault(); setHoras(h); }}>{t}</a>)}</div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {tot === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8 }}>
          <Card l="Erros no cliente" v={tot.client_error} ab={() => setDrill({ event: 'client_error' })} /><Card l="Chamadas à API falhadas" v={tot.api_error} ab={() => setFiltro('api_error')} />
          <Card l="Chamadas lentas (>3s)" v={tot.api_slow} ab={() => setFiltro('api_slow')} /><Card l="Visitas registadas" v={tot.page_view} />
        </div>
      )}
      <h2 className="nx-sec">Rotas com problemas</h2>
      <div className="nx-filtros"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar rota ou método" aria-label="Filtrar rota" />{FILTROS.map(([k, t]) => <button key={k} type="button" className={`btn ${filtro === k ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFiltro(k)}>{t}</button>)}<button type="button" className="btn btn-outline" onClick={csv} disabled={!linhas.length}>Exportar CSV</button></div>
      <p className="u-caption">{quando && `Atualizado às ${quando} · atualiza sozinho de minuto a minuto`}</p>
      {rotas === null ? null : !rotas.length ? <div className="nx-empty"><h3>Sem falhas nem lentidão no período. Tudo saudável.</h3></div> : !linhas.length ? <div className="nx-empty"><h3>Nada corresponde ao filtro.</h3></div> : (
        <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}><thead><tr style={{ textAlign: 'left' }}><th>Rota</th><th>Tipo</th><th><button type="button" onClick={() => ordenar('count')} style={{ background: 'none', border: 0, font: 'inherit', fontWeight: 700, color: 'inherit', cursor: 'pointer' }}>Ocorrências{seta('count')}</button></th><th><button type="button" onClick={() => ordenar('users')} style={{ background: 'none', border: 0, font: 'inherit', fontWeight: 700, color: 'inherit', cursor: 'pointer' }}>Utilizadores{seta('users')}</button></th><th><button type="button" onClick={() => ordenar('dur')} style={{ background: 'none', border: 0, font: 'inherit', fontWeight: 700, color: 'inherit', cursor: 'pointer' }}>Duração{seta('dur')}</button></th><th /></tr></thead>
          <tbody>{linhas.map((r, i) => <tr key={i} style={{ borderTop: '1px solid var(--brd)' }}><td style={{ padding: 8, overflowWrap: 'anywhere' }}><b>{r.method || '—'}</b> {r.path || '—'}</td><td>{r.event === 'api_error' ? 'Falha' : 'Lenta'}</td><td><b>{r.count}</b></td><td>{r.affected_users}</td><td>{r.avg_duration_ms != null ? `${r.avg_duration_ms}ms` : '—'}</td><td><button className="btn btn-outline" onClick={() => setDrill({ event: r.event, path: r.path, method: r.method })}>Ver</button></td></tr>)}</tbody></table></div>
      )}
      {drill && <Ocorrencias filtro={drill} horas={horas} fechar={() => setDrill(null)} />}
    </>
  );
}
