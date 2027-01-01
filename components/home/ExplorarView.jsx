'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { cld, cldPoster, mt, shortLocation, logoDaLoja } from '@/lib/format';
import { CATS, slugCat } from '@/lib/categorias';
import { useSession } from '@/lib/session';
import { produtosVisiveis, usarUtilizador } from '@/lib/ocultar';
import { avisar } from '@/lib/avisos';
import { enfileirar } from '@/lib/fila-acoes';
import ProductCard from '@/components/ProductCard';
import Icone from '@/components/Icone';
import Stars from '@/components/Stars';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import BotaoSeguir from '@/components/marketplace/BotaoSeguir';

// Explorar = explorar.html do www (ronda 208c): mesmo DOM, mesmas classes (xp-*, exp-*), CSS em app/explorar/explorar.css.
// Mantém a lógica do original: separadores, carrossel (swipe + 4 s + pontos), categorias, Destaques, Tendências, Reels, Lojas, ordenação e scroll infinito.
const sv = (d, p, w = 24, sw = 2) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const I = {
  compass: sv(<><circle cx="12" cy="12" r="9.5" /><polygon points="15.8 8.2 13.6 13.6 8.2 15.8 10.4 10.4 15.8 8.2" fill="currentColor" stroke="none" /></>),
  users: sv(<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  spark: sv(<><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 3v4M17 5h4M5 17v4M3 19h4" /></>),
  play: sv(<><circle cx="12" cy="12" r="9.5" /><polygon points="10 8 16 12 10 16" fill="currentColor" stroke="none" /></>),
  playSolid: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7 4 20 12 7 20" /></svg>,
  grid: sv(<><rect x="3.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.8" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.8" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.8" /></>),
  chevR: sv(<polyline points="9 18 15 12 9 6" />, 0, 24, 2.4),
  arrowR: sv(<><line x1="5" y1="12" x2="19" y2="12" /><polyline points="13 6 19 12 13 18" /></>, 0, 24, 2.4),
  pin: sv(<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  star: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>,
  flame: <svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="xpFl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF8A00" /><stop offset="1" stopColor="#E11D48" /></linearGradient></defs><path fill="url(#xpFl)" d="M12.8 2.2c.4 3-1 4.6-2.4 6.2C8.9 10 7.5 11.6 7.5 14a4.7 4.7 0 0 0 9.4.3c0-1.5-.6-2.6-1.4-3.6-.2 1-.7 1.7-1.5 2 .5-3-.1-6.7-1.2-10.5z" /><path fill="#fff" fillOpacity=".55" d="M12 22a3.2 3.2 0 0 1-3.2-3.2c0-1.7 1.3-2.5 2.1-3.7.3 1 1.2 1.3 1.9 1.9.7.6 1.4 1.3 1.4 2.4A2.2 2.2 0 0 1 12 22z" /></svg>,
  store: sv(<><path d="M3 9l1.2-5h15.6L21 9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M5 12v8h14v-8" /><path d="M10 20v-4h4v4" /></>, 0, 24, 2.2),
  bag: sv(<><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></>, 0, 24, 2.2),
  shield: sv(<><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z" /><polyline points="8.5 12 11 14.5 15.5 9.5" /></>, 0, 24, 2.2),
  truck: sv(<><rect x="1.5" y="6" width="13" height="10" rx="1.5" /><path d="M14.5 9.5h4l3 3.5V16h-7" /><circle cx="6.5" cy="17.5" r="2" /><circle cx="17.5" cy="17.5" r="2" /></>, 0, 24, 2.2),
  phonepay: sv(<><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><line x1="10.5" y1="18.5" x2="13.5" y2="18.5" /><path d="M9.5 9.5l2 2 3.5-3.5" /></>, 0, 24, 2.2),
  trend: sv(<><polyline points="2 17 9 10 13 14 21 6" /><polyline points="15 6 21 6 21 12" /></>, 0, 24, 2.4),
};
const Coracao = ({ on }) => <svg className="ico-inline" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke={on ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>;
const CURTO = { 'Telemóveis e Acessórios': 'Telemóveis', 'Saúde e Beleza': 'Beleza', 'Electrodomésticos': 'Electrodom.' };
const fmtN = (n) => { n = Number(n) || 0; return n >= 1000 ? (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k' : String(n); };
const SLIDES = [
  { h: 'Explore o melhor ', s: 'do Sokofy', sub: 'Descubra lojas, produtos e novidades perto de si.', ico: 'compass', cta: 'Descobrir', cat: null },
  { h: 'Venda mais ', s: 'com o seu bazar', sub: 'Uma loja online completa para impulsionar as suas vendas.', img: '/images/vantagens/01_vende_mais.png', cta: 'Começar a vender', href: '/meu-bazar' },
  { h: 'Compre com ', s: 'confiança', sub: 'Compras seguras, vendedores verificados e entrega em todo o país.', img: '/images/vantagens/02_compra_confianca.png', cta: 'Comprar agora', href: '/produtos' },
  { h: 'As melhores ', s: 'ofertas', sub: 'Promoções e descontos de vendedores de todo o país.', ico: 'percent', cta: 'Ver ofertas', cat: '' },
  { h: 'Tecnologia ', s: 'sempre à mão', sub: 'Telemóveis, acessórios e eletrónicos de lojas verificadas.', ico: 'bulb', cta: 'Ver tecnologia', cat: 'Electrónicos' },
  { h: 'Casa ', s: 'e jardim', sub: 'Tudo para decorar, arrumar e cuidar do seu espaço.', ico: 'home', cta: 'Ver casa e jardim', cat: 'Casa e Jardim' },
  { h: 'Beleza ', s: 'e cuidados', sub: 'Produtos de beleza e saúde de bazares de confiança.', ico: 'heart', cta: 'Ver beleza', cat: 'Saúde e Beleza' },
  { h: 'Desporto ', s: 'em movimento', sub: 'Equipamento e roupa para treinar e jogar.', ico: 'trophy', cta: 'Ver desporto', cat: 'Desporto' },
];
const Esqueleto = ({ n = 6 }) => Array.from({ length: n }, (_, i) => (
  <div className="skel-card" key={i}><div className="skel skel-img" /><div style={{ padding: '10px 0 4px' }}><div className="skel skel-text" style={{ width: '55%' }} /><div className="skel skel-title" style={{ width: '80%' }} /><div className="skel skel-text" style={{ width: '40%' }} /></div></div>
));
const EsqueletoDest = () => Array.from({ length: 4 }, (_, i) => (
  <div className="xp-pc skel-card" key={i}><div className="xp-pc-img" /><div className="xp-pc-body"><div className="ln" style={{ width: '80%' }} /><div className="ln" style={{ width: '55%' }} /><div className="ln" style={{ width: '65%' }} /></div></div>
));
const EsqueletoLojas = () => Array.from({ length: 4 }, (_, i) => (
  <div className="skel-exp-store" key={i}><div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><div className="skel skel-avatar" /><div className="skel skel-text" style={{ width: '70%' }} /><div className="skel skel-text" style={{ width: '45%' }} /><div className="skel skel-text" style={{ width: '100%', height: 34, marginBottom: 0, borderRadius: 12 }} /></div></div>
));

function CartaoDestaque({ p, i, logado, ir }) {
  const [fav, setFav] = useState(!!p.isFavorite);
  const img = cld(p.images?.[0]?.url || '', 400);
  const velho = p.originalPrice || p.oldPrice || p.comparePrice || 0;
  const desc = velho > p.price;
  const pct = desc ? Math.round((1 - p.price / velho) * 100) : 0;
  async function alternar(e) {
    e.stopPropagation();
    const era = fav; setFav(!era);
    try { const r = await request('POST', `/products/${encodeURIComponent(p.id)}/favorite`); const a = r?.data?.isFavorite; if (typeof a === 'boolean') setFav(a); avisar(a ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.', a ? 'ok' : 'info'); }
    catch (err) { if (err?.networkError) { enfileirar(`favorite:${p.id}`, 'favorite', { productId: p.id }, 'favorito', { alternancia: true }); avisar('Sem ligação — vai ficar guardado assim que a internet voltar.', 'warn', 4000); } else { setFav(era); avisar(err?.message || 'Não foi possível guardar.', 'err'); } }
  }
  return (
    <div className="xp-pc" id={`xpc-${p.id}`} onClick={() => ir(`/produto/${p.slug || p.id}`)}>
      <div className="xp-pc-img">
        {img ? <img decoding="async" src={img} alt={p.name} loading="lazy" /> : <span className="xp-pc-nophoto">Sem foto</span>}
        {desc ? <span className="xp-pc-badge disc">-{pct}%</span> : i === 0 ? <span className="xp-pc-badge">Em alta</span> : p.featured ? <span className="xp-pc-badge">Destaque</span> : null}
        {logado && <button type="button" className="xp-pc-fav" aria-label="Guardar nos favoritos" onClick={alternar}><Coracao on={fav} /></button>}
      </div>
      <div className="xp-pc-body">
        <div className="xp-pc-name" title={p.name}>{p.name}</div>
        {p.ratingCount ? <div className="xp-pc-meta xp-pc-meta--rate"><span className="star">{I.star}</span><b>{Number(p.rating || 0).toFixed(1)}</b><span>({p.ratingCount})</span></div> : null}
        {p.location ? <div className="xp-pc-meta xp-pc-meta--loc">{I.pin}<span>{shortLocation(p.location)}</span></div> : null}
        <div className="xp-pc-price"><b>{mt(p.price)}</b>{desc ? <s>{mt(velho)}</s> : null}</div>
      </div>
    </div>
  );
}

function CartaoLoja({ b, ir }) {
  const verificada = !!(b.seller?.verifiedSeller || b.verified);
  const nota = b.seller?.rating || 0, n = b.seller?.ratingCount || 0;
  return (
    <div className="exp-store-card" onClick={() => ir(`/loja/${b.slug || b.id}`)}>
      <div className="exp-store-top">
        <AvatarLoja nome={b.name} size={42} foto={logoDaLoja(b)} verificada={verificada} />
        <div className="exp-store-t"><div className="exp-store-name">{b.name}</div><div className="exp-store-cat">{b.category || 'Loja'}</div></div>
      </div>
      <div className="exp-store-rating"><Stars value={nota} /><span>{n ? `${nota.toFixed(1)} (${n})` : 'Sem avaliações'}</span></div>
      {b.location ? <div className="exp-store-loc"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg><span>{shortLocation(b.location)}</span></div> : <div className="exp-store-loc exp-store-loc--empty" aria-hidden="true" />}
      <div className="exp-store-follow" onClick={(e) => e.stopPropagation()}><BotaoSeguir bazarId={b.id} seguindo={!!b.isFollowing} /></div>
    </div>
  );
}

// Carrossel: o slide seguinte espreita à direita; scroll-snap nativo, avanço a cada 4 s (com fade), pausa com o dedo, pontos sincronizados.
function Hero({ slides, aoAbrir }) {
  const faixa = useRef(null), pontos = useRef(null), idx = useRef(0), timer = useRef(null);
  const [activo, setActivo] = useState(0);
  const lista = () => Array.from(faixa.current?.children || []);
  const gut = () => parseFloat(getComputedStyle(faixa.current).paddingLeft) || 0;
  const marcar = useCallback((i) => { idx.current = i; setActivo(i); }, []);
  const snap = useCallback((i, suave) => {
    const el = lista()[i]; if (!el) return;
    marcar(i);
    const esq = Math.max(0, el.offsetLeft - gut());
    faixa.current.style.scrollSnapType = 'none';
    faixa.current.scrollTo({ left: esq, behavior: 'auto' });
    if (suave) { el.classList.remove('is-enter'); void el.offsetWidth; el.classList.add('is-enter'); el.addEventListener('animationend', () => el.classList.remove('is-enter'), { once: true }); }
    setTimeout(() => {
      const f = faixa.current; if (!f || !f.isConnected) return;
      if (Math.abs(f.scrollLeft - Math.min(esq, f.scrollWidth - f.clientWidth)) > 2) f.scrollLeft = esq;
      f.style.scrollSnapType = '';
    }, 60);
  }, [marcar]);
  const reiniciar = useCallback(() => { clearInterval(timer.current); timer.current = setInterval(() => snap((idx.current + 1) % slides.length, true), 4000); }, [snap, slides.length]);
  useEffect(() => {
    const f = faixa.current; if (!f) return undefined;
    let raf = 0;
    const sync = () => {
      const x = f.scrollLeft + gut(); let melhor = 0, d0 = Infinity;
      lista().forEach((s, i) => { const d = Math.abs(s.offsetLeft - x); if (d < d0) { d0 = d; melhor = i; } });
      if (melhor !== idx.current) marcar(melhor);
    };
    const aoScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); };
    const pausa = () => { clearInterval(timer.current); pontos.current?.classList.add('paused'); };
    const retoma = () => { pontos.current?.classList.remove('paused'); reiniciar(); };
    f.addEventListener('scroll', aoScroll, { passive: true }); f.addEventListener('touchstart', pausa, { passive: true }); f.addEventListener('touchend', retoma, { passive: true });
    reiniciar();
    return () => { clearInterval(timer.current); cancelAnimationFrame(raf); f.removeEventListener('scroll', aoScroll); f.removeEventListener('touchstart', pausa); f.removeEventListener('touchend', retoma); };
  }, [marcar, reiniciar, slides.length]);
  return (
    <>
      <div className="exp-hero-carousel">
        <div className="exp-hero-clip">
          <div className="exp-hero-track xp-bleed" id="exp-hero-track" ref={faixa}>
            {slides.map((s, i) => s.banner ? (
              <button type="button" key={`b${s.banner.id}`} className={`exp-hero-slide exp-hero-slide--img${i === activo ? ' is-active' : ''}`} aria-label={s.alt || 'Ver destaque'} onClick={() => aoAbrir(i)}><img decoding="async" src={s.img} alt={s.alt || ''} loading="lazy" draggable="false" /></button>
            ) : (
              <div key={i} className={`exp-hero-slide exp-hero-slide--txt${i === activo ? ' is-active' : ''}`}>
                <div className="exp-hero-text">
                  <h2>{s.h}<span>{s.s}</span></h2>
                  <p>{s.sub}</p>
                  <button className="exp-hero-btn" onClick={() => aoAbrir(i)}>{s.cta}</button>
                </div>
                {s.img ? <div className="exp-hero-img"><img decoding="async" src={s.img} alt="" loading="lazy" draggable="false" /></div> : <div className="exp-hero-img exp-hero-img--ico" aria-hidden="true"><Icone n={s.ico || 'store'} s={34} w={1.7} /></div>}
              </div>
            ))}
          </div>
          <span className="exp-hero-count" id="exp-hero-count" aria-hidden="true">{activo + 1}/{slides.length}</span>
        </div>
      </div>
      <div className="exp-hero-dots" id="exp-hero-dots" ref={pontos}>{slides.map((_, i) => <span key={i} className={i === activo ? 'on' : ''} onClick={() => { snap(i, true); reiniciar(); }} />)}</div>
    </>
  );
}

export default function ExplorarView() {
  const router = useRouter();
  const { logado, user } = useSession();
  const ir = useCallback((h) => router.push(h), [router]);
  const vista = useRef(null), catsRef = useRef(null), catsWrap = useRef(null), sentinela = useRef(null), gridRef = useRef(null);
  const [cat, setCat] = useState(''), [sort, setSort] = useState('recommended');
  const [dest, setDest] = useState(null), [destErro, setDestErro] = useState(false);
  const [tend, setTend] = useState([]);
  const [thumbs, setThumbs] = useState([]);
  const [lojas, setLojas] = useState(null), [lojasErro, setLojasErro] = useState(false);
  const [prods, setProds] = useState(null), [maisA, setMaisA] = useState(false);
  const [prodsErro, setProdsErro] = useState(false);
  const [slides, setSlides] = useState(SLIDES);
  const est = useRef({ pagina: 1, fim: false, ocupado: false, cat: '', sort: 'recommended', gen: 0 });

  useEffect(() => { usarUtilizador(user?.id); }, [user?.id]);
  useEffect(() => { const v = vista.current; if (v) v.style.setProperty('--xp-gut', (parseFloat(getComputedStyle(v).paddingLeft) || 16) + 'px'); }, []);

  const carregarDest = useCallback(async (c) => {
    const g = ++est.current.gen; setDest(null); setDestErro(false);
    try { const r = await request('GET', '/products', { params: { category: c || undefined, sort: 'sales', page: 1, limit: 10 } }); if (g === est.current.gen) setDest(r?.data?.products || []); }
    catch { if (g === est.current.gen) setDestErro(true); }
  }, []);
  const carregarLojas = useCallback(async () => {
    setLojas(null); setLojasErro(false);
    try { const r = await request('GET', '/bazars', { params: { sort: 'rating', limit: 12 } }); setLojas(r?.data?.bazars || []); } catch { setLojasErro(true); }
  }, []);
  const carregar = useCallback(async (pagina) => {
    const e = est.current; if (e.ocupado) return; e.ocupado = true;
    if (pagina === 1) { e.fim = false; setProds(null); setProdsErro(false); } else setMaisA(true);
    try {
      const r = await request('GET', '/products', { params: { category: e.cat || undefined, sort: e.sort, page: pagina, limit: 24 } });
      const lista = r?.data?.products || [], meta = r?.data?.meta || {};
      e.fim = !lista.length || (meta.pages ? (meta.page || pagina) >= meta.pages : lista.length < 24);
      const vis = produtosVisiveis(lista);
      setProds((a) => (pagina === 1 ? vis : [...(a || []), ...vis])); e.pagina = pagina;
    } catch { if (pagina === 1) { setProdsErro(true); setProds([]); } }
    finally { e.ocupado = false; setMaisA(false); }
  }, []);

  // Arranque: banners do admin entram a seguir aos slides fixos; o resto carrega em paralelo.
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await request('GET', '/banners', { params: { placement: 'EXPLORE' } });
        const l = (r?.data?.banners || r?.data?.items || []).filter((b) => b && b.imageUrl);
        l.forEach((b) => request('POST', `/banners/${encodeURIComponent(b.id)}/impression`, { body: {} }).catch(() => {}));
        vivo && l.length && setSlides([...SLIDES, ...l.map((b) => ({ img: b.imageUrl, alt: b.title || 'Destaque', banner: b }))]);
      } catch {}
    })();
    request('GET', '/products/categories-overview').then((r) => { const c = (r?.data?.categories || []).filter((x) => x.count > 0).sort((a, b) => b.count - a.count).slice(0, 8); vivo && setTend(c); }).catch(() => {});
    if (window.innerWidth >= 520) request('GET', '/reels', { params: { page: 1, limit: 3 } }).then((r) => {
      const u = (r?.data?.reels || []).map((x) => { const im = x.images?.length ? x.images.map((i) => i.url) : (x.imageUrl ? [x.imageUrl] : []); return x.videoUrl ? cldPoster(x.videoUrl, 200) : (im[0] ? cld(im[0], 200) : ''); }).filter(Boolean).slice(0, 3);
      vivo && setThumbs(u);
    }).catch(() => {});
    carregarDest(''); carregarLojas(); carregar(1);
    return () => { vivo = false; };
  }, [carregarDest, carregarLojas, carregar]);

  // Scroll infinito (rootMargin 600px, como no original).
  useEffect(() => {
    const el = sentinela.current; if (!el) return undefined;
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting && !est.current.ocupado && !est.current.fim && est.current.pagina) carregar(est.current.pagina + 1); }, { rootMargin: '600px 0px' });
    io.observe(el); return () => io.disconnect();
  }, [carregar, prods]);

  // Categorias: botão › só aparece enquanto há mais para a direita.
  useEffect(() => {
    const el = catsRef.current, w = catsWrap.current; if (!el || !w) return undefined;
    const sync = () => w.classList.toggle('is-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    el.addEventListener('scroll', sync, { passive: true }); requestAnimationFrame(sync);
    return () => el.removeEventListener('scroll', sync);
  }, []);

  const escolherCat = (c, rolar) => {
    est.current.cat = c || ''; setCat(c || ''); carregarDest(c || ''); carregar(1);
    if (rolar) document.getElementById('xp-dest-sec')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const ordenar = (s) => { est.current.sort = s; setSort(s); carregar(1); };
  const separador = (q) => { if (q === 'videos') return ir('/reels'); if (!logado) return ir('/entrar'); ir(q === 'following' ? '/?tab=following' : '/'); };
  const aoAbrir = (i) => {
    const s = slides[i];
    if (s.banner) {
      const b = s.banner; request('POST', `/banners/${encodeURIComponent(b.id)}/click`, { body: {} }).catch(() => {});
      const v = b.linkValue || '';
      if (b.linkType === 'PRODUCT' && v) ir(`/produto/${encodeURIComponent(v)}`);
      else if (b.linkType === 'BAZAR' && v) ir(`/loja/${encodeURIComponent(v)}`);
      else if (b.linkType === 'CATEGORY' && v) escolherCat(v, true);
      else if (b.linkType === 'URL' && /^https?:\/\//i.test(v)) window.open(v, '_blank', 'noopener');
      return;
    }
    if (typeof s.cat === 'string') escolherCat(s.cat, true);
    else if (s.href) ir(s.href);
    else gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const verTodosDest = () => ir(`/produtos?ordem=sales${cat ? `&categoria=${slugCat(cat)}` : ''}`);

  return (
    <div id="view" className="pg-body hm xp" ref={vista}>
      <nav className="xp-tabs xp-bleed" aria-label="Secções">
        <button type="button" className="xp-tab on" aria-current="page">{I.compass}<span>Explorar</span></button>
        <button type="button" className="xp-tab" onClick={() => separador('following')}>{I.users}<span>Seguindo</span></button>
        <button type="button" className="xp-tab" onClick={() => separador('foryou')}>{I.spark}<span>Para si</span></button>
        <button type="button" className="xp-tab" onClick={() => separador('videos')}>{I.play}<span>Vídeos</span></button>
      </nav>

      <Hero slides={slides} aoAbrir={aoAbrir} />

      <div className="xp-cats-wrap" id="xp-cats-wrap" ref={catsWrap}>
        <div className="xp-cats xp-strip xp-bleed" id="xp-cats" ref={catsRef}>
          {[{ l: '', n: 'Tudo', ico: null }, ...CATS.map((c) => ({ l: c.l, n: CURTO[c.l] || c.l, ico: c.ico, color: c.color || '#64748B' }))].map((c) => (
            <button type="button" key={c.l || 'tudo'} className={`xp-cat${cat === c.l ? ' on' : ''}`} data-cat={c.l} onClick={(e) => { if (c.l !== cat) { escolherCat(c.l, false); e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } }}>
              <span className="xp-cat-ico" style={c.color ? { background: `${c.color}1F`, color: c.color } : { background: 'var(--surf2)', color: 'var(--b-700)' }}>{c.ico ? <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: c.ico }} /> : I.grid}</span><span className="xp-cat-lbl">{c.n}</span>
            </button>
          ))}
        </div>
        <button type="button" className="xp-cats-next" id="xp-cats-next" aria-label="Mais categorias" onClick={() => catsRef.current?.scrollBy({ left: Math.max(200, catsRef.current.clientWidth * 0.7), behavior: 'smooth' })}>{I.chevR}</button>
      </div>

      <section className="xp-trust" aria-label="Porque comprar no Sokofy">
        <div className="xp-trust-i"><span className="xp-trust-ico xp-trust-ico--g">{I.shield}</span><b>Compra segura</b></div>
        <div className="xp-trust-i"><span className="xp-trust-ico xp-trust-ico--b">{I.truck}</span><b>Entrega nacional</b></div>
        <div className="xp-trust-i"><span className="xp-trust-ico xp-trust-ico--o">{I.phonepay}</span><b>M‑Pesa e e‑Mola</b></div>
      </section>

      <section className="exp-sec" id="xp-dest-sec">
        <div className="xp-head">
          <span className="xp-head-ico xp-head-ico--orange">{I.flame}</span>
          <div className="xp-head-text"><h2>Destaques</h2><p>Mais procurados esta semana</p></div>
          <button type="button" className="xp-head-link press" onClick={verTodosDest}>Ver todos {I.chevR}</button>
        </div>
        <div className="xp-dest xp-strip xp-bleed" id="xp-dest">
          {dest === null && !destErro ? <EsqueletoDest /> : destErro ? <div className="xp-empty">Não foi possível carregar os destaques. <button type="button" className="xp-head-link" onClick={() => carregarDest(cat)}>Tentar novamente</button></div>
            : dest.length ? dest.map((p, i) => <CartaoDestaque key={p.id} p={p} i={i} logado={logado} ir={ir} />) : <div className="xp-empty">Ainda sem destaques {cat ? 'nesta categoria' : 'por agora'}.</div>}
        </div>
      </section>

      <section className="exp-sec" id="xp-trend-sec" hidden={!tend.length}>
        <div className="xp-head">
          <span className="xp-head-ico xp-head-ico--rose">{I.trend}</span>
          <div className="xp-head-text"><h2>Tendências</h2><p>O que está em alta agora</p></div>
          <button type="button" className="xp-head-link press" onClick={() => ir('/categorias')}>Ver mais {I.chevR}</button>
        </div>
        <div className="xp-trend xp-strip xp-bleed" id="xp-trend">
          {tend.map((c) => {
            const meta = CATS.find((x) => x.l === c.category), cor = meta?.color || '#64748B', rot = CURTO[c.category] || c.category;
            return (
              <div key={c.category} className="xp-tr press" role="button" tabIndex={0} aria-label={`${rot}, ${c.count} produtos`} onClick={() => ir(`/produtos?categoria=${slugCat(c.category)}`)} onKeyDown={(e) => { if (e.key === 'Enter') ir(`/produtos?categoria=${slugCat(c.category)}`); }}>
                <div className="xp-tr-art" style={{ background: `linear-gradient(135deg,${cor}2E 0%,${cor}66 100%)`, color: cor }}>{meta?.ico ? <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: meta.ico }} /> : I.grid}</div>
                <div className="xp-tr-foot">
                  <div><div className="xp-tr-name">{rot}</div><div className="xp-tr-count" title={`${c.count} produtos`}>{fmtN(c.count)} {Number(c.count) === 1 ? 'produto' : 'produtos'}</div></div>
                  <span className="xp-tr-go">{I.chevR}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <button type="button" className="xp-reels press" id="xp-reels" onClick={() => ir('/reels')}>
        <span className="xp-reels-play">{I.playSolid}</span>
        <span className="xp-reels-text"><b>Reels em alta</b><span>Descubra conteúdos incríveis</span></span>
        <span className={`xp-reels-thumbs${thumbs.length ? ' has' : ''}`} id="xp-reels-thumbs" aria-hidden="true">{thumbs.map((u) => <img key={u} decoding="async" src={u} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />)}</span>
        <span className="xp-reels-cta">Ver vídeos {I.arrowR}</span>
      </button>

      <div className="exp-sec">
        <div className="xp-head">
          <span className="xp-head-ico xp-head-ico--purple">{I.store}</span>
          <div className="xp-head-text"><h2>Lojas em destaque</h2><p>Vendedores mais bem avaliados</p></div>
          <button type="button" className="xp-head-link press" onClick={() => ir('/lojas')}>Ver todas {I.chevR}</button>
        </div>
        <div id="exp-bazars" className="exp-store-strip">
          {lojas === null && !lojasErro ? <EsqueletoLojas /> : lojasErro ? <div className="xp-empty">Não foi possível carregar as lojas.<button type="button" className="xp-head-link" onClick={carregarLojas}>Tentar novamente</button></div>
            : lojas.length ? lojas.map((b) => <CartaoLoja key={b.id} b={b} ir={ir} />) : <div className="xp-empty">Ainda sem lojas para mostrar.</div>}
        </div>
      </div>

      <div className="xp-head">
        <span className="xp-head-ico xp-head-ico--blue">{I.bag}</span>
        <div className="xp-head-text"><h2>Produtos</h2><p>Ordene como preferir</p></div>
      </div>
      <div className="exp-sort" id="exp-sort">
        {[['recommended', 'Para si'], ['sales', 'Em alta'], ['new', 'Recentes'], ['rating', 'Mais avaliados']].map(([k, r]) => <button key={k} className={`exp-sort-btn${sort === k ? ' on' : ''}`} data-sort={k} onClick={() => ordenar(k)}>{r}</button>)}
      </div>

      <div id="exp-grid" className="p-grid u-mt-14" ref={gridRef}>
        {prods === null ? <Esqueleto /> : prodsErro ? <div className="empty u-col-span" role="alert"><h3>Não foi possível carregar os produtos</h3><p>Verifique a internet.</p><button type="button" className="btn btn-primary btn-sm" onClick={() => carregar(1)}>Tentar de novo</button></div> : prods.length ? prods.map((p) => <ProductCard key={p.id} p={p} />) : <div className="empty u-col-span"><h3>Sem resultados</h3><p>Experimente outra categoria</p></div>}
      </div>
      <div id="exp-loadmore" ref={sentinela} style={{ textAlign: 'center', padding: 20, minHeight: 1 }}>{maisA ? <span className="spinner spinner-dark" /> : null}</div>
    </div>
  );
}
