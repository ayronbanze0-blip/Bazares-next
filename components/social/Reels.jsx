'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import ReelAccoes from './ReelAccoes';

function Reel({ r }) {
  const v = useRef(null);
  useEffect(() => {
    const el = v.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); }, { threshold: 0.7 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const url = r.videoUrl || r.mediaUrl || r.url;
  const loja = r.bazar || r.author;
  return (
    <section style={{ position: 'relative', height: 'calc(100dvh - 120px)', scrollSnapAlign: 'start', background: '#000', borderRadius: 16, overflow: 'hidden', marginBottom: 12 }}>
      {url ? <video ref={v} src={url} poster={r.thumbnailUrl || r.posterUrl} muted loop playsInline preload={typeof window !== 'undefined' && window.__bzPoupar ? 'none' : 'metadata'} controls={false} onClick={(e) => (e.currentTarget.muted = !e.currentTarget.muted)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="nx-empty" style={{ color: '#fff' }}>Vídeo indisponível</div>}
      <ReelAccoes r={r} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, color: '#fff', background: 'linear-gradient(transparent, rgba(0,0,0,.7))' }}>
        {loja?.name && <b>{loja.slug || loja.id ? <Link href={`/loja/${loja.slug || loja.id}`} style={{ color: '#fff' }}>{loja.name}</Link> : loja.name}</b>}
        {(r.caption || r.description) && <p style={{ margin: '4px 0', overflowWrap: 'anywhere' }}>{String(r.caption || r.description).slice(0, 160)}</p>}
        {r.product?.slug || r.productId ? <Link className="btn btn-primary" href={`/produto/${r.product?.slug || r.productId}`}>Ver produto</Link> : null}
      </div>
    </section>
  );
}
export default function Reels() {
  const [l, setL] = useState([]);
  const [pg, setPg] = useState(1);
  const [fim, setFim] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const mais = useCallback(async () => {
    if (busy || fim) return; setBusy(true);
    try { const d = (await request('GET', '/reels', { params: { page: pg, limit: 10 } }))?.data; const n = d?.reels || []; setL((x) => [...x, ...n.filter((r) => !x.some((y) => y.id === r.id))]); setPg((p) => p + 1); if (n.length < 10 || (d?.meta?.pages && pg >= d.meta.pages)) setFim(true); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar os reels.'); setFim(true); }
    setBusy(false);
  }, [pg, busy, fim]);
  useEffect(() => { mais(); /* eslint-disable-next-line */ }, []);
  return (
    <div style={{ scrollSnapType: 'y proximity' }}>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {l.map((r) => <Reel key={r.id} r={r} />)}
      {!l.length && !busy && !erro && <div className="nx-empty"><h3>Ainda sem reels</h3></div>}
      {!fim && <button className="btn btn-outline" type="button" onClick={mais} disabled={busy} style={{ width: '100%' }}>{busy ? 'A carregar…' : 'Ver mais'}</button>}
    </div>
  );
}
