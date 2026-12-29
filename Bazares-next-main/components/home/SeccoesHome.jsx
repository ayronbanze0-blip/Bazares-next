'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { cld, mt, shortLocation } from '@/lib/format';
import { CATS, slugCat } from '@/lib/categorias';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { enfileirar } from '@/lib/fila-acoes';
import { diversificar, escolherTendencias, PROMO } from '@/lib/home-selecao';
import Icone from '@/components/Icone';

// Blocos da home do www (home.html, ronda 208c): Tendências, Produtos para si, Comunidades e o banner "Vantagens" que roda a cada 5 s.
const CORACAO = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>;
const ESTRELA = <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>;
const PIN = <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>;

function CartaoHome({ p, pequeno }) {
  const router = useRouter();
  const { logado } = useSession();
  const [fav, setFav] = useState(!!p.isFavorite);
  const img = cld(p.images?.[0]?.url || '', 300);
  const velho = p.originalPrice || p.oldPrice || p.comparePrice || 0;
  const desc = velho > p.price ? Math.round((1 - p.price / velho) * 100) : 0;
  const ir = () => router.push(`/produto/${p.slug || p.id}`);
  async function alternar(e) {
    e.stopPropagation();
    if (!logado) return router.push('/entrar');
    const era = fav; setFav(!era);
    try { const r = await request('POST', `/products/${encodeURIComponent(p.id)}/favorite`); const a = r?.data?.isFavorite; if (typeof a === 'boolean') setFav(a); avisar(a ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.', a ? 'ok' : 'info'); }
    catch (err) { if (err?.networkError) { enfileirar(`favorite:${p.id}`, 'favorite', { productId: p.id }, 'favorito', { alternancia: true }); avisar('Sem ligação — vai ficar guardado assim que a internet voltar.', 'warn', 4000); } else { setFav(era); avisar(err?.message || 'Não foi possível guardar.', 'err'); } }
  }
  return (
    <div className={`hpc${pequeno ? ' hpc--s' : ''} anim-item`} id={`pcard-${p.id}`} role="link" tabIndex={0} onClick={ir} onKeyDown={(e) => { if (e.key === 'Enter') ir(); }}>
      <div className="hpc-im">
        {img ? <img decoding="async" src={img} alt={p.name} loading="lazy" /> : <Icone n="box" s={pequeno ? 22 : 28} w={1.6} />}
        {pequeno ? null : desc ? <span className="hpc-tag hpc-tag--disc">-{desc}%</span> : <span className="hpc-tag">Mais vendido</span>}
        <button type="button" className={`hpc-fav${fav ? ' on' : ''}`} aria-label="Guardar nos favoritos" onClick={alternar}>{CORACAO}</button>
      </div>
      {pequeno ? null : <div className="hpc-m hpc-store">{p.bazar?.name || ''}</div>}
      <b className="hpc-name" title={p.name}>{p.name}</b>
      {p.ratingCount ? <div className="hpc-rate">{ESTRELA}<span><b>{Number(p.rating || 0).toFixed(1)}</b> ({p.ratingCount})</span></div> : null}
      {p.location ? <div className="hpc-m hpc-loc">{PIN}<span>{shortLocation(p.location)}</span></div> : null}
      <div className="hpc-p">{mt(p.price)}</div>
    </div>
  );
}

export function Tendencias() {
  const router = useRouter();
  const [lista, setLista] = useState(null);
  useEffect(() => { let v = true; request('GET', '/products', { params: { limit: 40, sort: 'sales' } }).then((r) => v && setLista(escolherTendencias(r?.data?.products || [], 4))).catch(() => v && setLista([])); return () => { v = false; }; }, []);
  if (lista && !lista.length) return null;
  return (
    <div className="home-section" id="trending-section">
      <div className="sec-head">
        <div className="sec-head-text"><h2 className="sec-title"><span className="sec-ico sec-ico--orange"><Icone n="flame" s={16} w={2} /></span>Tendências</h2><p className="sec-sub">Anúncios completos e mais vendidos</p></div>
        <button type="button" className="sec-link press" onClick={() => router.push('/produtos?ordem=sales')}>Ver tudo</button>
      </div>
      {lista === null ? <div id="trending-strip" className="hpc-grid hpc-reserve skel" style={{ minHeight: 150 }} aria-busy="true" /> : <div id="trending-strip" className="hpc-grid">{lista.map((p) => <CartaoHome key={p.id} p={p} />)}</div>}
    </div>
  );
}

export function ProdutosParaSi() {
  const router = useRouter();
  const [lista, setLista] = useState(null);
  useEffect(() => {
    let v = true;
    (async () => {
      try {
        let r = await request('GET', '/products', { params: { limit: 20, sort: 'recommended' } }).catch(() => null), l = r?.data?.products || [];
        if (!l.length) { r = await request('GET', '/products', { params: { limit: 20, sort: 'new' } }).catch(() => null); l = r?.data?.products || []; }
        v && setLista(diversificar(l, 3).slice(0, 10));
      } catch { v && setLista([]); }
    })();
    return () => { v = false; };
  }, []);
  if (lista && !lista.length) return null;
  return (
    <div className="home-section" id="reco-products-section">
      <div className="sec-head">
        <div className="sec-head-text"><h2 className="sec-title"><span className="sec-ico"><Icone n="star" s={16} w={2} /></span>Produtos para si</h2><p className="sec-sub">Com base nos seus favoritos e compras</p></div>
        <button type="button" className="sec-link press" onClick={() => router.push('/produtos')}>Ver tudo</button>
      </div>
      {lista === null ? <div id="reco-products-strip" className="hpc-strip hpc-reserve skel" style={{ minHeight: 140 }} aria-busy="true" /> : <div id="reco-products-strip" className="hpc-strip">{lista.map((p) => <CartaoHome key={p.id} p={p} pequeno />)}</div>}
    </div>
  );
}

export function Comunidades() {
  const router = useRouter();
  const [cats, setCats] = useState([]);
  useEffect(() => { let v = true; request('GET', '/products/categories-overview').then((r) => v && setCats(r?.data?.categories || [])).catch(() => {}); return () => { v = false; }; }, []);
  if (!cats.length) return null;
  return (
    <div className="home-section" id="communities-section">
      <div className="sec-head"><div className="sec-head-text"><h2 className="sec-title"><span className="sec-ico sec-ico--blue"><Icone n="users" s={16} w={2} /></span>Comunidades</h2><p className="sec-sub">Categorias com mais produtos agora</p></div></div>
      <div id="communities-strip" className="chip-strip" style={{ display: 'flex', gap: 10, overflowX: 'auto', padding: 2 }}>
        {cats.map((c) => { const m = CATS.find((x) => x.l === c.category); return (
          <div key={c.category} className="comm-chip" onClick={() => router.push(`/produtos?categoria=${slugCat(c.category)}`)}>
            <div className="comm-chip-ico">{m?.ico ? <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: m.ico }} /> : <Icone n="grid" s={16} />}</div>
            <b>{m?.l || c.category}</b><span>{c.count} produtos</span>
          </div>
        ); })}
      </div>
    </div>
  );
}

// Banner verde "Vantagens": a cada 5 s troca título, subtítulo e foto com fade; quem ainda não vende vê o CTA mudar junto (dinamico).
export function BannerVantagens({ vende }) {
  const [i, setI] = useState(0), [fora, setFora] = useState(false), t = useRef(null);
  useEffect(() => {
    const id = setInterval(() => { setFora(true); t.current = setTimeout(() => { setI((n) => (n + 1) % PROMO.length); setFora(false); }, 260); }, 5000);
    return () => { clearInterval(id); clearTimeout(t.current); };
  }, []);
  const v = PROMO[i], alvo = vende ? { href: '/premium', cta: 'Ver mais' } : { href: v.href, cta: v.cta };
  const cl = fora ? ' promo-txt-out' : '';
  return (
    <Link className="promo-banner press" id="promo-banner" href={alvo.href}>
      <div className="promo-img-frame"><img decoding="async" id="promo-img" className={fora ? 'promo-img-out' : ''} src={v.img} alt="" /></div>
      <div className="promo-banner-text"><small className="pb-kicker"><Icone n="sparkle" s={11} w={2.2} />Vantagens</small><b id="promo-titulo" className={cl.trim()}>{v.texto}</b><span className={`promo-sub${cl}`} id="promo-subtitulo">{v.sub}</span></div>
      <em id="promo-cta">{alvo.cta}</em>
    </Link>
  );
}
