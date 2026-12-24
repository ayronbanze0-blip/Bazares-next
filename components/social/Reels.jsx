'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import ReelAccoes from './ReelAccoes';
import './reels.css';
import Icone from '@/components/Icone';

function Reel({ r }) {
  const v = useRef(null), barra = useRef(null);
  const [seguir, setSeguir] = useState(!!r.bazar?.isFollowing);
  async function alternarSeguir() {
    const era = seguir; setSeguir(!era);
    try { await request('POST', `/bazars/${encodeURIComponent(r.bazar.id)}/follow`, { body: {} }); } catch { setSeguir(era); }
  }
  useEffect(() => {
    const el = v.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); }, { threshold: 0.7 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const url = r.videoUrl || r.mediaUrl || r.url;
  const loja = r.bazar || r.author;
  return (
    <div className="reel-slide">
      <div className="reel-media">
        {url ? <video className="reel-fg" ref={v} src={url} onTimeUpdate={(e) => { const t = e.currentTarget; if (barra.current && t.duration) barra.current.style.width = `${(t.currentTime / t.duration) * 100}%`; }} poster={r.thumbnailUrl || r.posterUrl} muted loop playsInline preload={typeof window !== 'undefined' && window.__bzPoupar ? 'none' : 'metadata'} onClick={(e) => (e.currentTarget.muted = !e.currentTarget.muted)} /> : <div style={{ color: "#fff", display: "grid", placeItems: "center", height: "100%" }}>Vídeo indisponível</div>}
        <div className="reel-gradient" />
      </div>
      <div className="reel-info">
        {loja?.name && <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="nx-av" style={{ width: 30, height: 30 }}>{loja.logoUrl ? <img src={loja.logoUrl} alt="" width="30" height="30" style={{ borderRadius: '50%' }} /> : <Icone n="store" s={16} w={2} />}</span>
          <strong style={{ fontSize: 14 }}>{loja.slug || loja.id ? <Link href={`/loja/${loja.slug || loja.id}`} style={{ color: '#fff' }}>{loja.name}</Link> : loja.name}</strong>
          {r.bazar?.id && <button type="button" className={`btn ${seguir ? 'btn-follow-on' : 'btn-follow-off'} btn-xs`} onClick={alternarSeguir} style={{ borderRadius: 'var(--pill)', padding: '5px 14px', ...(seguir ? {} : { color: '#fff', borderColor: 'rgba(255,255,255,.5)' }) }}>{seguir ? 'A seguir' : 'Seguir'}</button>}
        </div>}
        {(r.caption || r.description) && <div style={{ fontSize: 15, fontWeight: 700, overflowWrap: 'anywhere' }}>{String(r.caption || r.description).slice(0, 160)}</div>}
      </div>
      <ReelAccoes r={r} />
      <div className="reel-progress"><div className="reel-progress-track"><div className="reel-progress-fill" ref={barra} /><div className="reel-progress-thumb" /></div></div>
    </div>
  );
}
export default function Reels() {
  const [l, setL] = useState([]);
  const [pg, setPg] = useState(1);
  const [fim, setFim] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const [aSeguir, setASeguir] = useState(false);
  const mais = useCallback(async () => {
    if (busy || fim) return; setBusy(true);
    try { const d = (await request('GET', '/reels', { params: { page: pg, limit: 10 } }))?.data; const n = d?.reels || []; setL((x) => [...x, ...n.filter((r) => !x.some((y) => y.id === r.id))]); setPg((p) => p + 1); if (n.length < 10 || (d?.meta?.pages && pg >= d.meta.pages)) setFim(true); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar os reels.'); setFim(true); }
    setBusy(false);
  }, [pg, busy, fim]);
  useEffect(() => { mais(); /* eslint-disable-next-line */ }, []);
  useEffect(() => { document.body.classList.add('reels-fullscreen'); return () => document.body.classList.remove('reels-fullscreen'); }, []);
  return (
    <>
      <div className="reel-topbar">
        <Link className="reel-back-btn" href="/" aria-label="Voltar"><Icone n="arrowLeft" s={20} w={2.2} /></Link>
        <div className="reel-tabs">
          <button type="button" className={`reel-tab-btn${aSeguir ? '' : ' active'}`} onClick={() => setASeguir(false)}>Para si</button>
          <button type="button" className={`reel-tab-btn${aSeguir ? ' active' : ''}`} onClick={() => setASeguir(true)}>A seguir</button>
        </div>
        <Link className="reel-back-btn" href="/reels/novo" aria-label="Criar Reel"><Icone n="plus" s={20} w={2.2} /></Link>
        <Link className="reel-back-btn" href="/menu" aria-label="Mais opções"><Icone n="more" s={20} w={2} /></Link>
      </div>
      <div className="reel-scroll">
        {erro && <p className="alert a-err" role="alert">{erro}</p>}
        {l.filter((r) => !aSeguir || r.bazar?.isFollowing).map((r) => <Reel key={r.id} r={r} />)}
        {!l.length && !busy && !erro && <div className="empty"><h3>Ainda sem reels</h3></div>}
        {!fim && <button className="btn btn-outline" type="button" onClick={mais} disabled={busy} style={{ width: '100%' }}>{busy ? 'A carregar…' : 'Ver mais'}</button>}
      </div>
    </>
  );
}
