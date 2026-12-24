'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld, timeAgo } from '@/lib/format';
import Icone from '@/components/Icone';
import Folha from '@/components/financeiro/Folha';
import { bloquear, libertar } from '@/lib/scroll-lock';
import { perguntar } from '@/lib/camadas';

const FUNDOS = ['#00A3F5', '#FFA101', '#7B3FE4', '#E5484D', '#12A150', '#0B1B2B', '#D6409F', '#3E63DD'];
const DURACAO = 5000;

function Visualizador({ grupos, inicio, fechar, marcarVisto, removido }) {
  const { logado } = useSession();
  const [meuBazar, setMeuBazar] = useState(null);
  const [g, setG] = useState(inicio);
  const [i, setI] = useState(() => Math.max(0, grupos[inicio].stories.findIndex((s) => !s.seen)));
  const [pausa, setPausa] = useState(false);
  const [prog, setProg] = useState(0);
  const [resp, setResp] = useState('');
  const [aviso, setAviso] = useState('');
  const [vis, setVis] = useState(null); // { itens, total, erro } — quem viu a história (só o dono)
  const grupo = grupos[g], h = grupo.stories[i];
  const vistas = useRef(new Set());
  // Dono da história = quem tem este bazar: ganha Editar e Eliminar (como o menu "Gerir história" do vanilla).
  useEffect(() => { if (!logado) return; let vivo = true; request('GET', '/bazars/me', { ttl: 60000 }).then((r) => { const d = r?.data; vivo && setMeuBazar(d?.bazar?.id || (d?.bazars || [])[0]?.id || null); }).catch(() => {}); return () => { vivo = false; }; }, [logado]);

  const seguinte = useCallback(() => {
    if (i < grupo.stories.length - 1) setI(i + 1);
    else if (g < grupos.length - 1) { setG(g + 1); setI(0); } else fechar();
  }, [i, g, grupo, grupos.length, fechar]);
  const anterior = () => { if (i > 0) setI(i - 1); else if (g > 0) { setG(g - 1); setI(0); } };

  // Marca como vista (uma vez por sessão do visualizador) quando há sessão.
  useEffect(() => {
    if (!h || vistas.current.has(h.id)) return;
    vistas.current.add(h.id);
    marcarVisto(grupo.bazar?.id, h.id);
    if (logado) request('POST', `/stories/${encodeURIComponent(h.id)}/view`).catch(() => {});
  }, [h, grupo, logado, marcarVisto]);

  // Barra de progresso e avanço automático (pausa ao carregar no ecrã e enquanto se escreve).
  useEffect(() => {
    setProg(0); setAviso('');
    if (h?.videoUrl) return; // vídeo: o avanço vem do evento "ended"
    let t0 = performance.now(), gasto = 0, raf;
    const passo = (t) => {
      if (!pausa) { gasto += t - t0; setProg(Math.min(1, gasto / DURACAO)); if (gasto >= DURACAO) return seguinte(); }
      t0 = t; raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [g, i, pausa, h, seguinte]);

  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') fechar(); else if (e.key === 'ArrowRight') seguinte(); else if (e.key === 'ArrowLeft') anterior(); };
    window.addEventListener('keydown', k); bloquear();
    return () => { window.removeEventListener('keydown', k); libertar(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seguinte, fechar]);

  async function verVistas() {
    setPausa(true); setVis({ itens: null, total: 0 });
    try { const d = (await request('GET', `/stories/${encodeURIComponent(h.id)}/viewers`))?.data || {}; const v = d.views || d.viewers || []; setVis({ itens: v, total: Number(d.count ?? v.length) || 0 }); }
    catch (err) { setVis({ itens: [], total: 0, erro: err?.message || 'Não foi possível carregar.' }); }
  }
  function fecharVistas() { setVis(null); setPausa(false); }
  async function eliminar() {
    setPausa(true);
    if (!await perguntar('Eliminar esta história? Esta acção não pode ser desfeita.')) { setPausa(false); return; }
    try { await request('DELETE', `/stories/${encodeURIComponent(h.id)}`); removido(grupo.bazar?.id, h.id); fechar(); }
    catch (err) { setAviso(err?.message || 'Não foi possível eliminar a história.'); setPausa(false); }
  }
  async function responder(e) {
    e.preventDefault();
    const text = resp.trim(); if (!text) return;
    try { await request('POST', `/stories/${encodeURIComponent(h.id)}/reply`, { body: { text } }); setResp(''); setAviso('Resposta enviada.'); }
    catch (err) { setAviso(err?.message || 'Não foi possível enviar.'); }
    setPausa(false);
  }
  if (!h) return null;
  return (
    <div className="nx-hv" role="dialog" aria-modal="true" aria-label={`História de ${grupo.bazar?.name || 'loja'}`}>
      <div className="nx-hv-barras">{grupo.stories.map((s, k) => <span key={s.id}><b style={{ width: `${k < i ? 100 : k === i ? prog * 100 : 0}%` }} /></span>)}</div>
      <div className="nx-hv-topo">
        <span><b>{grupo.bazar?.slug || grupo.bazar?.id ? <Link href={`/loja/${grupo.bazar.slug || grupo.bazar.id}`} style={{ color: '#fff' }}>{grupo.bazar.name}</Link> : grupo.bazar?.name}</b> <small style={{ opacity: .7 }}>{timeAgo(h.createdAt)}</small></span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {meuBazar && grupo.bazar?.id === meuBazar && <>
            <button type="button" onClick={verVistas} aria-label="Ver quem viu esta história" style={{ display: 'grid', placeItems: 'center', width: 36, height: 36 }}><Icone n="eye" s={18} w={2} /></button>
            <Link href={`/historias/${encodeURIComponent(h.id)}/editar`} aria-label="Editar história" style={{ color: '#fff', display: 'grid', placeItems: 'center', width: 36, height: 36 }}><Icone n="edit" s={18} w={2} /></Link>
            <button type="button" onClick={eliminar} aria-label="Eliminar história" style={{ display: 'grid', placeItems: 'center' }}><Icone n="trash" s={18} w={2} /></button>
          </>}
          <button type="button" onClick={fechar} aria-label="Fechar">×</button>
        </span>
      </div>
      <div className="nx-hv-corpo" onPointerDown={() => setPausa(true)} onPointerUp={() => setPausa(false)} onPointerLeave={() => setPausa(false)}>
        {h.videoUrl ? <video key={h.id} src={h.videoUrl} autoPlay playsInline muted onEnded={seguinte} onTimeUpdate={(e) => setProg(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration : 0)} />
          : h.imageUrl ? <img key={h.id} src={cld(h.imageUrl, 900)} alt={h.text || 'História'} />
          : <div className="nx-hv-texto" style={{ background: FUNDOS[(Number(h.backgroundId) || 1) - 1] || FUNDOS[0] }}>{h.text}</div>}
        <div className="nx-hv-zonas"><button type="button" aria-label="Anterior" onClick={anterior} /><button type="button" aria-label="Seguinte" onClick={seguinte} /></div>
      </div>
      {(h.imageUrl || h.videoUrl) && h.text && <p style={{ margin: 0, padding: '8px 16px', textAlign: 'center', overflowWrap: 'anywhere' }}>{h.text}</p>}
      {h.product?.id && <p style={{ margin: 0, padding: '0 12px 6px', textAlign: 'center' }}><Link className="btn btn-primary" href={`/produto/${h.product.slug || h.product.id}`}>Ver {h.product.name}</Link></p>}
      {aviso && <p role="status" style={{ margin: 0, textAlign: 'center', fontSize: 13 }}>{aviso}</p>}
      {logado
        ? <form className="nx-hv-rodape" onSubmit={responder}><input value={resp} maxLength={500} onFocus={() => setPausa(true)} onBlur={() => setPausa(false)} onChange={(e) => setResp(e.target.value)} placeholder="Responder à história…" aria-label="Responder à história" /><button className="btn btn-primary" type="submit" disabled={!resp.trim()}>Enviar</button></form>
        : <p style={{ textAlign: 'center', fontSize: 13, opacity: .8, margin: 0, padding: '8px 12px calc(10px + env(safe-area-inset-bottom))' }}><Link href="/entrar" style={{ color: '#fff' }}>Entre</Link> para responder.</p>}
      {vis && (
        <Folha titulo={vis.itens === null ? 'Visualizações' : `${vis.total} ${vis.total === 1 ? 'visualização' : 'visualizações'}`} fechar={fecharVistas}>
          {vis.itens === null ? <p className="u-caption" aria-busy="true">A carregar…</p> : vis.erro ? <p className="alert a-err" role="alert">{vis.erro}</p> : !vis.itens.length ? <p className="u-caption">Ainda ninguém viu esta história.</p> : (
            <div style={{ display: 'grid', gap: 10, maxHeight: '50dvh', overflowY: 'auto' }}>
              {vis.itens.map((v, k) => { const u = v.user || v; return <div key={v.id || u.id || k} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="nx-av" aria-hidden="true" style={{ width: 32, height: 32 }}>{(u.name || '?').charAt(0).toUpperCase()}</span><b style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{u.name}</b><span className="u-caption">{timeAgo(v.createdAt)}</span></div>; })}
            </div>
          )}
        </Folha>
      )}
    </div>
  );
}

// Barra de histórias (GET /stories, agrupadas por loja; as por ver aparecem primeiro e com anel colorido).
export default function Historias() {
  const [grupos, setGrupos] = useState(null);
  const [aberto, setAberto] = useState(-1);
  const { logado, user } = useSession();
  useEffect(() => { request('GET', '/stories', { ttl: 30000 }).then((r) => setGrupos(r?.data?.groups || [])).catch(() => setGrupos([])); }, []);
  const marcarVisto = useCallback((bazarId, id) => setGrupos((l) => (l || []).map((x) => (x.bazar?.id !== bazarId ? x : { ...x, stories: x.stories.map((s) => (s.id === id ? { ...s, seen: true } : s)), hasUnseen: x.stories.some((s) => s.id !== id && !s.seen) }))), []);
  const fechar = useCallback(() => setAberto(-1), []);
  const removido = useCallback((bazarId, id) => setGrupos((l) => (l || []).map((x) => (x.bazar?.id !== bazarId ? x : { ...x, stories: x.stories.filter((s) => s.id !== id) })).filter((x) => x.stories.length)), []);
  if (!grupos?.length) return logado && grupos ? (
    <div className="stories-bar" style={{ display: 'flex' }}>
      <Link className="sc-card sc-card--add story-tile" href="/historias/nova" aria-label="Criar história">
        <div className="sc-add-media"><div className="sc-add-initial">{(user?.name || '?').trim().charAt(0).toUpperCase()}</div></div>
        <span className="sc-plus" aria-hidden="true"><Icone n="plus" s={18} w={3} /></span>
        <span className="sc-add-label">Criar história</span>
      </Link>
    </div>
  ) : null;
  return (
    <>
      <div className="nx-hist" role="list" aria-label="Histórias">
        {grupos.map((x, k) => (
          <button key={x.bazar?.id || k} type="button" role="listitem" onClick={() => setAberto(k)} aria-label={`Ver histórias de ${x.bazar?.name}${x.hasUnseen ? ' (novas)' : ''}`}>
            <span className="anel" data-visto={!x.hasUnseen}>{x.bazar?.logoUrl ? <img src={cld(x.bazar.logoUrl, 120)} alt="" loading="lazy" /> : <i />}</span>
            <small>{x.bazar?.name}</small>
          </button>
        ))}
      </div>
      {aberto >= 0 && grupos[aberto] && <Visualizador grupos={grupos} inicio={aberto} fechar={fechar} marcarVisto={marcarVisto} removido={removido} />}
    </>
  );
}
