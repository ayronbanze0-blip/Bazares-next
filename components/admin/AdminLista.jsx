'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { ADMIN } from '@/lib/admin-cfg';

// Lista administrativa genérica: GET paginado + acções por linha (PATCH/POST/DELETE) com confirmação nas destrutivas.
// cfg: { endpoint, chave, titulo: (x)=>string, sub: (x)=>string, acoes: [{ l, metodo, url:(x)=>string, body?, confirmar?, mostrar?:(x)=>bool }], filtro? }
export default function AdminLista({ nome, cfg: cfgProp }) {
  const cfg = cfgProp || ADMIN[nome];
  const [l, setL] = useState(null);
  const [pg, setPg] = useState(1);
  const [meta, setMeta] = useState({});
  const [q, setQ] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState('');
  const [painel, setPainel] = useState(null); // { a, x, v }: acção que pede um texto antes de enviar
  const [filtro, setFiltro] = useState(0);
  const [feito, setFeito] = useState('');
  const [busca, setBusca] = useState(''); // só é enviada ao servidor ao submeter
  const carregar = useCallback(async () => {
    try { const d = (await request('GET', cfg.endpoint, { params: { page: pg, limit: 20, q: busca || undefined, ...cfg.filtros?.[filtro]?.[1] } }))?.data; setL(d?.[cfg.chave] || (Array.isArray(d) ? d : [])); setMeta(d?.meta || {}); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); }
  }, [cfg.endpoint, cfg.chave, cfg.filtros, pg, busca, filtro]);
  useEffect(() => { carregar(); }, [carregar]);

  async function acao(a, x, valor) {
    if (a.confirmar && !await perguntar(typeof a.confirmar === 'function' ? a.confirmar(x) : a.confirmar)) return;
    const rotulo = typeof a.l === 'function' ? a.l(x) : a.l;
    setBusy(rotulo + x.id); setErro(''); setFeito('');
    try { await request(a.metodo, a.url(x), { body: a.metodo === 'DELETE' ? undefined : a.body ? a.body(x, valor) : {} }); await carregar(); setFeito(`${rotulo}: concluído.`); }
    catch (e) { setErro(e?.message || 'Não foi possível concluir.'); }
    setBusy('');
  }
  const visiveis = (l || []).filter((x) => cfg.pesquisaServidor || !q.trim() || `${cfg.titulo(x)} ${cfg.sub?.(x) || ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  function exportar() {
    // aspas duplicadas e prefixo contra fórmulas na folha de cálculo
    const celula = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const linhas = [['ID', 'Título', 'Detalhe', 'Estado', 'Data'], ...visiveis.map((x) => [x.id, cfg.titulo(x), cfg.sub?.(x), cfg.estado?.(x), x.createdAt])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + linhas.map((r) => r.map(celula).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: `sokofy-${cfg.chave}.csv` }).click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      {cfg.pesquisa !== false && <form className="nx-filtros" onSubmit={(e) => { e.preventDefault(); setPg(1); setBusca(q.trim()); }}><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={cfg.pesquisaServidor ? 'Pesquisar e premir Enter' : 'Filtrar esta página'} aria-label="Pesquisar" /></form>}
      {cfg.filtros && <div className="nx-chips">{cfg.filtros.map(([nomeF], i) => <button key={nomeF} type="button" className="adm-chip" aria-pressed={filtro === i} onClick={() => { setFiltro(i); setPg(1); setL(null); }}>{nomeF}</button>)}</div>}
      <div className="adm-topo"><span className="u-caption">{meta.total ?? visiveis.length} registos</span><button type="button" className="adm-btn" disabled={!visiveis.length} onClick={exportar}>Exportar CSV</button></div>
      {feito && <p className="alert" role="status">{feito}</p>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {l === null ? <div className="empty" aria-busy="true">A carregar…</div> : !visiveis.length ? <div className="empty"><h3>Sem resultados</h3></div> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {visiveis.map((x) => (
            <div key={x.id} className="nx-loja" style={{ display: 'block' }}>
              <div className="adm-topo"><b style={{ overflowWrap: 'anywhere' }}>{cfg.titulo(x)}</b>{cfg.estado?.(x) && <span className="adm-estado">{String(cfg.estado(x)).replace(/_/g, ' ')}</span>}</div>
              <div className="u-caption" style={{ overflowWrap: 'anywhere' }}>{cfg.sub?.(x)}{x.createdAt ? ` · ${timeAgo(x.createdAt)}` : ''}</div>
              {(cfg.acoes || []).filter((a) => !a.mostrar || a.mostrar(x)).length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{cfg.acoes.filter((a) => !a.mostrar || a.mostrar(x)).map((a) => <button key={a.l} className={`btn btn-outline${a.perigo ? ' adm-perigo' : ''}`} type="button" disabled={!!busy} onClick={() => (a.campo ? setPainel({ a, x, v: '' }) : acao(a, x))}>{typeof a.l === 'function' ? a.l(x) : a.l}</button>)}</div>}
              {painel && painel.x === x && <form style={{ display: 'grid', gap: 8, marginTop: 8 }} onSubmit={async (e) => { e.preventDefault(); const v = painel.v.trim(); if (!v) return setErro(`${painel.a.campo.l}: escreva o texto.`); const { a: ac } = painel; setPainel(null); await acao({ ...ac, campo: undefined }, x, v); }}><label className="u-caption" htmlFor={`ad-c-${x.id}`}>{painel.a.campo.l}</label><textarea id={`ad-c-${x.id}`} className="input" rows={3} maxLength={painel.a.campo.max || 1000} value={painel.v} onChange={(e) => setPainel({ ...painel, v: e.target.value })} /><div style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary" type="submit" disabled={!!busy}>Enviar</button><button className="btn btn-outline" type="button" onClick={() => setPainel(null)}>Cancelar</button></div></form>}
            </div>
          ))}
        </div>
      )}
      {meta.pages > 1 && <nav className="nx-pager"><button className="btn btn-outline" type="button" disabled={pg <= 1} onClick={() => setPg(pg - 1)}>‹ Anterior</button><span>Página {pg} de {meta.pages}</span><button className="btn btn-outline" type="button" disabled={pg >= meta.pages} onClick={() => setPg(pg + 1)}>Seguinte ›</button></nav>}
    </>
  );
}
