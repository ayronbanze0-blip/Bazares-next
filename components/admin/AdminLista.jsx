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
  const carregar = useCallback(async () => {
    try { const d = (await request('GET', cfg.endpoint, { params: { page: pg, limit: 20, q: q || undefined } }))?.data; setL(d?.[cfg.chave] || (Array.isArray(d) ? d : [])); setMeta(d?.meta || {}); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar.'); setL([]); }
  }, [cfg.endpoint, cfg.chave, pg, q]);
  useEffect(() => { carregar(); }, [carregar]);

  async function acao(a, x, valor) {
    if (a.confirmar && !await perguntar(typeof a.confirmar === 'function' ? a.confirmar(x) : a.confirmar)) return;
    setBusy(a.l + (x.id || '')); setErro('');
    try { await request(a.metodo, a.url(x), { body: a.metodo === 'DELETE' ? undefined : a.body ? a.body(x, valor) : {} }); await carregar(); }
    catch (e) { setErro(e?.message || 'Não foi possível concluir.'); }
    setBusy('');
  }
  return (
    <>
      {cfg.pesquisa !== false && <form className="nx-filtros" onSubmit={(e) => { e.preventDefault(); setPg(1); carregar(); }}><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar" aria-label="Pesquisar" /></form>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {l === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !l.length ? <div className="nx-empty"><h3>Sem resultados</h3></div> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {l.map((x) => (
            <div key={x.id} className="nx-loja" style={{ display: 'block' }}>
              <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{cfg.titulo(x)}</div>
              <div className="u-caption" style={{ overflowWrap: 'anywhere' }}>{cfg.sub?.(x)}{x.createdAt ? ` · ${timeAgo(x.createdAt)}` : ''}</div>
              {(cfg.acoes || []).filter((a) => !a.mostrar || a.mostrar(x)).length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{cfg.acoes.filter((a) => !a.mostrar || a.mostrar(x)).map((a) => <button key={a.l} className="btn btn-outline" type="button" disabled={!!busy} onClick={() => (a.campo ? setPainel({ a, x, v: '' }) : acao(a, x))}>{typeof a.l === 'function' ? a.l(x) : a.l}</button>)}</div>}
              {painel && painel.x === x && <form style={{ display: 'grid', gap: 8, marginTop: 8 }} onSubmit={async (e) => { e.preventDefault(); const v = painel.v.trim(); if (!v) return setErro(`${painel.a.campo.l}: escreva o texto.`); const { a: ac } = painel; setPainel(null); await acao({ ...ac, campo: undefined }, x, v); }}><label className="u-caption" htmlFor={`ad-c-${x.id}`}>{painel.a.campo.l}</label><textarea id={`ad-c-${x.id}`} className="input" rows={3} maxLength={painel.a.campo.max || 1000} value={painel.v} onChange={(e) => setPainel({ ...painel, v: e.target.value })} /><div style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary" type="submit" disabled={!!busy}>Enviar</button><button className="btn btn-outline" type="button" onClick={() => setPainel(null)}>Cancelar</button></div></form>}
            </div>
          ))}
        </div>
      )}
      {meta.pages > 1 && <nav className="nx-pager"><button className="btn btn-outline" type="button" disabled={pg <= 1} onClick={() => setPg(pg - 1)}>‹ Anterior</button><span>Página {pg} de {meta.pages}</span><button className="btn btn-outline" type="button" disabled={pg >= meta.pages} onClick={() => setPg(pg + 1)}>Seguinte ›</button></nav>}
    </>
  );
}
