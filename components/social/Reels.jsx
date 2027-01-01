'use client';
import { tocar } from '@/lib/sfx';
import { lerSoko } from '@/lib/soko';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useMeuBazar } from '@/lib/meu-bazar';
import { cld, logoDaLoja, mt } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { confirmar } from '@/lib/camadas';
import { definirOculto, estaOculto, estaSilenciada, desilenciar, silenciar, usarUtilizador } from '@/lib/ocultar';
import { copiarLigacao, guardarFoto, origemPublica } from '@/lib/partilhar';
import { reacaoPorValor } from '@/lib/reacoes';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import { ChatAvatar } from './chat-ui';
import Cadeia from '@/components/descoberta/Cadeia';
import Icone from '@/components/Icone';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Glifo, Explosao, useReaccao, usePressaoReaccao } from './Reaccao';
import SeguirPessoa from './SeguirPessoa';
import { FolhaItens, FolhaDenuncia, FolhaBloquear } from './Moderacao';
import { abrirOpcoesPost } from '@/components/FolhasPost';
import PartilharFeed from './PartilharFeed';
import Reactores from './Reactores';
import { abrirMenuPagina } from '@/lib/menu-pagina';
import AnuncioReel from './AnuncioReel';
import './reels.css';

// Porta de reels.html do vanilla: vídeos + reels de várias fotos + produtos a preencher, um gesto = um reel.
const Comentarios = dynamic(() => import('./Comentarios'), { ssr: false });
const CHAVE_MUDO = 'bz_reel_muted';
const lerMudo = () => { try { return localStorage.getItem(CHAVE_MUDO) === '1'; } catch { return false; } };

function redeLenta() {
  try {
    if (window.__bzPoupar) return true;
    const c = navigator.connection;
    return !!(c && (/(^|-)2g$|^3g$/.test(c.effectiveType || '') || (c.downlink && c.downlink < 1.5)));
  } catch { return false; }
}
// Mesmas transformações do vanilla: têm de bater com o `eager` do upload para o Cloudinary servir da cache.
function fonteVideo(url) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', redeLenta() ? '/upload/w_720,c_limit,q_auto:eco,f_auto/' : '/upload/w_1080,c_limit,q_auto:best,f_auto/');
}
const poster = (url) => (url && url.includes('res.cloudinary.com') && url.includes('/upload/') ? url.replace('/upload/', '/upload/so_0,w_480,q_auto:good,c_limit/').split('?')[0].replace(/\.\w+$/, '') + '.jpg' : undefined);
const comTransformacao = (url, t) => (url && url.includes('res.cloudinary.com') && url.includes('/upload/') ? url.replace('/upload/', `/upload/${t}/`) : url);
const fundoFoto = (u) => comTransformacao(u, 'w_640,e_blur:1200,q_auto:eco,f_auto,c_fill');
const frenteFoto = (u) => comTransformacao(u, 'w_1080,dpr_auto,q_auto:best,f_auto,c_limit');

const ICO = {
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-1.1 4.2L21 20l-4.4-1.1a8.5 8.5 0 1 1 4.4-7.4Z" />,
  bookmark: <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />,
  cart: <><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></>,
};
const Svg = ({ n, s = 29, cheio }) => <svg viewBox="0 0 24 24" fill={cheio ? 'currentColor' : 'none'} stroke={cheio ? 'none' : 'currentColor'} strokeWidth="2" width={s} height={s} aria-hidden="true">{ICO[n]}</svg>;
const Pontos = ({ s = 20, r = 1.9 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r={r} /><circle cx="12" cy="12" r={r} /><circle cx="12" cy="19" r={r} /></svg>;

// ─── Fotos: o dedo arrasta a foto; toque à esquerda/direita recua/avança; sem "wrap". ─────────────
function Fotos({ urls, alt, activo }) {
  const [idx, setIdx] = useState(0);
  const [arrasto, setArrasto] = useState(0);
  const [animar, setAnimar] = useState(false);
  const [carregadas, setCarregadas] = useState(() => new Set([0]));
  const palco = useRef(null), g = useRef(null), deslizado = useRef(0);
  const carregar = useCallback((...is) => setCarregadas((s) => { const n = is.filter((i) => i >= 0 && i < urls.length && !s.has(i)); return n.length ? new Set([...s, ...n]) : s; }), [urls.length]);
  useEffect(() => { if (activo) carregar(idx, idx + 1); }, [activo, idx, carregar]);

  const ir = (dir) => {
    const novo = Math.max(0, Math.min(urls.length - 1, idx + dir));
    setAnimar(true); setArrasto(0);
    carregar(novo - 1, novo, novo + 1);
    if (novo !== idx) { setIdx(novo); try { navigator.vibrate?.(8); } catch {} }
  };
  const inicio = (e) => {
    if (urls.length < 2 || e.touches.length !== 1) { g.current = null; return; }
    g.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), modo: '', dx: 0 };
  };
  const mover = (e) => {
    const a = g.current; if (!a) return;
    const dx = e.touches[0].clientX - a.x, dy = e.touches[0].clientY - a.y;
    if (!a.modo) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; a.modo = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'h' : 'v'; }
    if (a.modo !== 'h') return;
    a.dx = (idx === 0 && dx > 0) || (idx === urls.length - 1 && dx < 0) ? dx * 0.35 : dx; // resistência nas pontas
    carregar(idx - 1, idx + 1); setAnimar(false); setArrasto(a.dx);
  };
  const fim = () => {
    const a = g.current; g.current = null;
    if (!a || a.modo !== 'h') return;
    deslizado.current = Date.now(); // o "clique" fantasma do toque não troca outra vez
    const L = palco.current?.clientWidth || 360, v = Math.abs(a.dx) / Math.max(1, Date.now() - a.t);
    if (Math.abs(a.dx) > L * 0.2 || v > 0.45) ir(a.dx < 0 ? 1 : -1); else { setAnimar(true); setArrasto(0); }
  };
  const zona = (dir) => () => { if (Date.now() - deslizado.current >= 450) ir(dir); };
  const estilo = (i) => ({ transform: `translate3d(calc(${(i - idx) * 100}% + ${arrasto}px),0,0)`, transition: animar ? undefined : 'none', visibility: Math.abs(i - idx) <= 1 ? undefined : 'hidden' });
  return (
    <div className="reel-photo-stage" data-idx={idx} ref={palco} onTouchStart={inicio} onTouchMove={mover} onTouchEnd={fim} onTouchCancel={fim}>
      {urls.map((u, i) => (
        <Fragment key={i}>
          <img decoding="async" className="reel-bg" data-stage-i={i} src={carregadas.has(i) ? fundoFoto(u) : undefined} style={estilo(i)} alt="" aria-hidden="true" />
          <img decoding="async" className="reel-fg" data-stage-i={i} src={carregadas.has(i) ? frenteFoto(u) : undefined} style={estilo(i)} alt={alt} />
        </Fragment>
      ))}
      {urls.length > 1 && (<>
        <div className="reel-photo-tapzones" style={{ position: 'absolute', inset: 0, display: 'flex', zIndex: 2 }}>
          <div style={{ flex: 1 }} data-zona="ant" onClick={zona(-1)} /><div style={{ flex: 1 }} data-zona="seg" onClick={zona(1)} />
        </div>
        <div className="reel-photo-dots" style={{ position: 'absolute', top: 10, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 5, zIndex: 3 }}>
          {urls.map((_, i) => <span key={i} style={{ width: i === idx ? 16 : 6, height: 6, borderRadius: 3, background: i === idx ? '#fff' : 'rgba(255,255,255,.45)', transition: '.15s' }} />)}
        </div>
      </>)}
    </div>
  );
}

// ─── Barra de progresso: arrastar para avançar/recuar (seek ao largar). ──────────────────────────
function Progresso({ video, barraRef }) {
  const [activa, setActiva] = useState(false);
  const arrastar = useRef(false);
  const pct = (e) => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  const pintar = (p) => barraRef.current?.pintar(p * 100);
  const el = useRef(null);
  useEffect(() => {
    barraRef.current = {
      a_arrastar: () => arrastar.current,
      pintar: (p) => { const b = el.current; if (!b) return; b.querySelector('.reel-progress-fill').style.width = `${p}%`; b.querySelector('.reel-progress-thumb').style.left = `${p}%`; },
    };
  }, [barraRef]);
  return (
    <div ref={el} className={'reel-progress' + (activa ? ' active' : '')}
      onPointerDown={(e) => { e.stopPropagation(); arrastar.current = true; setActiva(true); e.currentTarget.setPointerCapture(e.pointerId); pintar(pct(e)); }}
      onPointerMove={(e) => { if (arrastar.current) pintar(pct(e)); }}
      onPointerUp={(e) => { if (!arrastar.current) return; arrastar.current = false; setActiva(false); const v = video.current; if (v?.duration) v.currentTime = pct(e) * v.duration; }}
      onPointerCancel={() => { arrastar.current = false; setActiva(false); }}>
      <div className="reel-progress-track"><div className="reel-progress-fill" /><div className="reel-progress-thumb" /></div>
    </div>
  );
}

function Slide({ p, i, dist, mudo, alternarMudo, forcarMudo, minha, logado, seguir, aSeguir, ocultar, apagar }) {
  const router = useRouter();
  const ehReel = p._kind === 'reel';
  const tipo = ehReel ? 'REEL' : 'PRODUCT';
  const video = useRef(null), barra = useRef(null), toque = useRef(null);
  const [aEncravar, setAEncravar] = useState(false);
  const [icone, setIcone] = useState(null); // { k, pausa }
  const [burst, setBurst] = useState(0);
  const [loja, setLoja] = useState(false);
  const [folha, setFolha] = useState(null); // 'menu' | 'coment' | 'denunciar' | 'bloquear' | 'quem'
  const [nComentarios, setNComentarios] = useState(Number(p.commentCount) || 0);
  const [guardado, setGuardado] = useState(!!(p.isFavorite || p.product?.isFavorite));
  const pedirLogin = useCallback(() => router.push('/entrar'), [router]);
  const { meu, total, reagir } = useReaccao(tipo, p.id, p.myReaction, p.likeCount, pedirLogin);
  const pressao = usePressaoReaccao(reagir);
  // Gestos: manter o dedo acelera o vídeo (2x); deslizar para a esquerda abre a loja.
  const [rapido, setRapido] = useState(false);
  const segura = useRef(null), longo = useRef(false), origem = useRef(null);
  const largar = () => { clearTimeout(segura.current); if (video.current) video.current.playbackRate = 1; setRapido(false); };
  const premir = (e) => {
    longo.current = false;
    if (e.target.closest('button,a') || !video.current || video.current.paused) return;
    segura.current = setTimeout(() => { longo.current = true; if (video.current) video.current.playbackRate = 2; setRapido(true); }, 400);
  };
  const tocou = (e) => { const t = e.touches[0]; origem.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; };
  const soltou = (e) => {
    const o = origem.current, t = e.changedTouches[0]; origem.current = null;
    if (!o || longo.current || e.target.closest('button,a,.reel-photo-stage')) return;
    const dx = t.clientX - o.x, dy = t.clientY - o.y;
    if (dx < -80 && Math.abs(dx) > 2 * Math.abs(dy) && sellerId) setLoja(true);
  };
  useEffect(() => () => clearTimeout(segura.current), []);
  useEffect(() => () => clearTimeout(toque.current), []);

  const temVideo = ehReel && !!p.videoUrl;
  const fotos = ehReel ? (p.images?.length ? p.images.map((x) => x.url) : p.imageUrl ? [p.imageUrl] : []) : [];
  const b = p.bazar || {};
  const sellerId = p.sellerId || p.seller?.id || b.sellerId || '';
  const ligado = lerSoko(ehReel ? p.text : '');
  const titulo = ehReel ? ligado.texto || p.product?.name || '' : p.name;
  const preco = ehReel ? p.product?.price : p.price;
  const produto = ehReel ? p.product : p;
  const irProduto = () => router.push(`/produto/${produto.slug || produto.id}`);
  const irInfo = () => (produto ? irProduto() : b.id && router.push(`/loja/${b.slug || b.id}`));

  // Janela de vídeo: actual toca; vizinhos pré-carregam; os outros largam o src (memória/decoder).
  useEffect(() => {
    const v = video.current; if (!v) return;
    const anexar = (preload) => { if (!v.getAttribute('src')) { v.preload = preload; v.src = fonteVideo(p.videoUrl); v.load(); } else if (preload === 'auto') v.preload = 'auto'; };
    if (dist === 0) {
      anexar('auto'); delete v.dataset.userPaused; v.muted = mudo;
      v.play()?.catch(() => { if (!v.muted) { v.muted = true; forcarMudo(); v.play()?.catch(() => {}); } });
      return;
    }
    v.pause(); setAEncravar(false);
    if (v.currentTime > 0.3) v.currentTime = 0;
    if (dist === 1) anexar(redeLenta() ? 'metadata' : 'auto');
    else if (dist === -1) anexar('metadata');
    else if (v.getAttribute('src')) { v.removeAttribute('src'); v.preload = 'none'; v.load(); }
    // `mudo` fica de fora: mudar o som não deve recomeçar nem retomar um vídeo em pausa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dist, p.videoUrl]);
  useEffect(() => { if (video.current && dist === 0) video.current.muted = mudo; }, [mudo, dist]);
  useEffect(() => {
    const f = () => { const v = video.current; if (!v || dist !== 0) return; if (document.hidden) v.pause(); else if (!v.dataset.userPaused) v.play()?.catch(() => {}); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [dist]);

  function alternarPlay() {
    const v = video.current; if (!v) return;
    if (v.paused) { delete v.dataset.userPaused; v.play()?.catch(() => {}); setIcone((x) => ({ k: (x?.k || 0) + 1, pausa: false })); }
    else { v.pause(); v.dataset.userPaused = '1'; setIcone((x) => ({ k: (x?.k || 0) + 1, pausa: true })); }
  }
  // Um toque = pausa/retoma (espera 260 ms); dois toques = gosto (só acrescenta, nunca retira).
  function tocar(e) {
    if (e.target.closest('button,a')) return;
    if (longo.current) { longo.current = false; return; }
    if (toque.current) { clearTimeout(toque.current); toque.current = null; if (logado) { setBurst((n) => n + 1); reagir(1, true); } else pedirLogin(); return; }
    toque.current = setTimeout(() => { toque.current = null; alternarPlay(); }, 260);
  }
  async function guardar() {
    if (!logado) return pedirLogin();
    if (!produto?.id) return avisar('Este reel não tem produto associado para guardar', 'info');
    try {
      const fav = !!(await request('POST', `/products/${encodeURIComponent(produto.id)}/favorite`))?.data?.isFavorite;
      setGuardado(fav); avisar(fav ? 'Guardado nos favoritos' : 'Removido dos favoritos', fav ? 'ok' : 'info');
    } catch (e) { avisar(e?.message || 'Não foi possível guardar.', 'err'); }
  }

  const ligacao = `${origemPublica()}${ehReel ? `/loja/${b.slug || b.id}` : `/produto/${p.slug || p.id}`}`;
  const foto = ehReel ? fotos[0] : p.images?.[0]?.url;
  const rotulo = ehReel ? 'reel' : 'produto';
  const grupos = minha
    ? [[
      { ico: 'eye', label: 'Ver publicação', run: () => router.push(ehReel ? `/loja/${b.slug || b.id}` : `/produto/${p.slug || p.id}`) },
      { ico: 'link', label: 'Partilhar', run: () => copiarLigacao(ligacao) },
      { ico: 'settings', label: 'Editar', run: () => router.push(ehReel ? `/reels/${p.id}/editar` : `/meus-produtos/${p.id}/editar`) },
    ], [{ ico: 'close', label: 'Apagar', danger: true, run: () => apagar(p) }]]
    : [[
      seguir && { ico: 'userMinus', label: 'Deixar de seguir', run: () => aSeguir(b.id) },
      { ico: 'eyeOff', label: 'Não quero ver isto', run: () => ocultar.item(tipo, p.id) },
      b.id && { ico: 'bellOff', label: 'Silenciar esta loja', run: () => ocultar.loja(b) },
      !ehReel && foto && { ico: 'image', label: 'Guardar foto', run: () => guardarFoto(foto) },
      { ico: 'link', label: 'Copiar ligação', run: () => copiarLigacao(ligacao) },
      !b.id && sellerId && { ico: 'userPlus', label: 'Adicionar amigo', run: async () => { setFolha(null); if (!logado) return pedirLogin(); try { await request('POST', `/friends/request/${encodeURIComponent(sellerId)}`, { body: {} }); avisar('Pedido de amizade enviado.', 'ok'); } catch (e) { avisar(e?.message || 'Não foi possível enviar o pedido.', 'err'); } } },
      sellerId && { ico: 'slash', label: b.id ? 'Bloquear loja' : 'Bloquear pessoa', danger: true, run: () => (logado ? setFolha('bloquear') : pedirLogin()) },
    ], [{ ico: 'flag', label: `Denunciar ${rotulo}`, danger: true, run: () => (logado ? setFolha('denunciar') : pedirLogin()) }]];

  const semImagem = <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--g-400)' }}><Icone n="image" s={48} w={1.5} /></div>;
  const cor = reacaoPorValor(meu)?.color;
  return (
    <div className={'reel-slide' + (Math.abs(dist) > 2 ? ' reel-far' : '')} data-i={i} id={`feed-${tipo}-${p.id}`}>
      <div className={'reel-media' + (aEncravar ? ' reel-buffering' : '')} onClick={tocar} onPointerDown={premir} onPointerUp={largar} onPointerCancel={largar} onPointerLeave={largar}
        onTouchStart={tocou} onTouchEnd={soltou} onContextMenu={(e) => e.preventDefault()} style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}>
        {rapido && <span style={{ position: 'absolute', top: 'calc(70px + env(safe-area-inset-top))', left: '50%', transform: 'translateX(-50%)', zIndex: 4, padding: '6px 14px', borderRadius: 999, background: 'rgba(0,0,0,.6)', color: '#fff', fontWeight: 700, fontSize: 13, pointerEvents: 'none' }}>2x ▸▸</span>}
        {temVideo ? (<>
          <video ref={video} className="reel-fg" poster={poster(p.videoUrl)} playsInline loop preload="none" disablePictureInPicture disableRemotePlayback
            onWaiting={(e) => !e.currentTarget.paused && setAEncravar(true)} onStalled={(e) => !e.currentTarget.paused && setAEncravar(true)}
            onPlaying={() => setAEncravar(false)} onCanPlay={() => setAEncravar(false)} onPause={() => setAEncravar(false)} onEmptied={() => setAEncravar(false)}
            onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration && !barra.current?.a_arrastar()) barra.current?.pintar((v.currentTime / v.duration) * 100); }} />
          <button type="button" className="reel-mute-btn" aria-label="Som" aria-pressed={mudo} onClick={(e) => { e.stopPropagation(); alternarMudo(); }}><Icone n={mudo ? 'volumeOff' : 'volumeOn'} s={18} w={2} /></button>
        </>) : ehReel ? (fotos.length ? <Fotos urls={fotos} alt={p.text || ''} activo={Math.abs(dist) <= 1} /> : semImagem)
          : foto ? (<>
            <img decoding="async" className="reel-bg" src={fundoFoto(foto)} alt="" loading="lazy" aria-hidden="true" />
            <img decoding="async" className="reel-fg" src={frenteFoto(foto)} alt={p.name || ''} loading="lazy" />
          </>) : semImagem}
        <div className="reel-gradient" />
        <div key={icone?.k || 0} className={'reel-tap-icon' + (icone ? ' show' : '')} data-estado={icone ? (icone.pausa ? 'pausa' : 'play') : undefined}>
          {icone && (icone.pausa ? <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg> : <Icone n="play" s={26} w={2.2} />)}
        </div>
        <Explosao chave={burst} valor={meu || 1} />
      </div>
      <div className="reel-info" onClick={irInfo}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span style={{ display: 'flex' }} onClick={(e) => { if (sellerId) { e.stopPropagation(); setLoja(true); } }}>{b.id ? <AvatarLoja nome={b.name || ''} size={30} foto={logoDaLoja(b)} /> : <ChatAvatar nome={b.name || ''} size={30} foto={logoDaLoja(b)} />}</span>
          <strong style={{ fontSize: 14 }} onClick={(e) => { if (sellerId) { e.stopPropagation(); setLoja(true); } }}>{b.name || ''}</strong>
          {!b.id && !minha && sellerId && <SeguirPessoa userId={sellerId} />}
          {b.id && !minha && <button type="button" className={`btn ${seguir ? 'btn-follow-on' : 'btn-follow-off'} btn-xs`} style={{ borderRadius: 'var(--pill)', padding: '5px 14px', ...(seguir ? {} : { color: '#fff', borderColor: 'rgba(255,255,255,.5)' }) }}
            onClick={(e) => { e.stopPropagation(); aSeguir(b.id); }}>{seguir ? 'A seguir' : 'Seguir'}</button>}
          <button type="button" className="btn-kebab btn-kebab--light" aria-label="Mais opções" onClick={(e) => { e.stopPropagation(); setFolha('menu'); }}><Icone n="more" s={18} w={2} /></button>
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 2, overflowWrap: 'anywhere' }}>{titulo}</div>
        {ligado.href && <button type="button" className="btn btn-primary btn-sm" style={{ margin: '4px 0' }} onClick={(e) => { e.stopPropagation(); router.push(ligado.href); }}>{ligado.rotulo}</button>}
        {preco != null && <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--b-300)' }}>{mt(preco)}</div>}
      </div>
      <div className="reel-actions">
        <button type="button" className={'reel-action-btn' + (meu ? ' liked' : '')} data-reaction={meu} style={cor ? { color: cor } : undefined} aria-label="Gosto" aria-pressed={!!meu} {...pressao.props}>
          <span style={{ display: 'inline-flex' }}><Glifo valor={meu} tamanho={31} /></span>
          <span onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setFolha('quem'); }}>{total}</span>
        </button>
        {p.allowComments === false
          ? <button type="button" className="reel-action-btn reel-action-btn--disabled" disabled title="O autor desligou os comentários"><Svg n="chat" s={30} /><span>0</span></button>
          : <button type="button" className="reel-action-btn" onClick={() => setFolha('coment')} aria-label="Comentários"><Svg n="chat" s={30} /><span>{nComentarios}</span></button>}
        <button type="button" className={'reel-action-btn' + (guardado ? ' faved' : '') + (!produto?.id ? ' reel-action-btn--disabled' : '')} aria-pressed={guardado} onClick={guardar}><Svg n="bookmark" cheio={guardado} />Guardar</button>
        <PartilharFeed tipo={tipo} id={p.id} slug={produto?.slug} titulo={titulo} contagem={Number(p.shareCount) || 0} classe="reel-action-btn" tam={29} zeroVazio />
        {produto && <button type="button" className="reel-action-btn" onClick={irProduto}><Svg n="cart" />Comprar</button>}
      </div>
      {ehReel && <Progresso video={video} barraRef={barra} />}
      {pressao.selector}
      {folha === 'menu' && <FolhaItens grupos={[...grupos, [{ ico: 'link', label: 'Guardar e mais', run: () => abrirOpcoesPost({ url: ligacao, nome: b?.name, slug: b?.slug }) }]]} Icone={Icone} fechar={() => setFolha((f) => (f === 'menu' ? null : f))} />}
      {folha === 'coment' && <ErrorBoundary nome="comentarios" compacto><Comentarios tipo={tipo} id={p.id} reaccao={{ meu, reagir }} aoMudarTotal={setNComentarios} fechar={() => setFolha(null)} /></ErrorBoundary>}
      {folha === 'quem' && <Reactores tipo={tipo} id={p.id} fechar={() => setFolha(null)} />}
      {folha === 'denunciar' && <FolhaDenuncia tipo={ehReel ? 'REEL' : 'PRODUCT'} id={p.id} fechar={() => setFolha(null)} />}
      {loja && <Cadeia inicio={{ t: 'pessoa', id: sellerId, nome: b.name || 'Vendedor' }} fechar={() => setLoja(false)} />}
      {folha === 'bloquear' && <FolhaBloquear userId={sellerId} fechar={() => setFolha(null)} feito={() => ocultar.loja(b, true)} />}
    </div>
  );
}

export default function Reels() {
  const router = useRouter();
  const { logado, pronto, user } = useSession();
  const meuBazar = useMeuBazar();
  const [itens, setItens] = useState(null);
  const [erro, setErro] = useState(false);
  const [indice, setIndice] = useState(0);
  const [escopo, setEscopo] = useState('foryou');
  const [mudo, setMudo] = useState(false);
  const [seguidas, setSeguidas] = useState({}); // bazarId → bool (partilhado por todos os slides da loja)
  const [escondidas, setEscondidas] = useState(() => new Set());
  const scroll = useRef(null), pista = useRef(null), obs = useRef(null);
  const est = useRef({ pagina: 0, fim: false, ocupado: false, geracao: 0, fixo: null });

  useEffect(() => { setMudo(lerMudo()); }, []);
  useEffect(() => { document.body.classList.add('reels-fullscreen'); return () => document.body.classList.remove('reels-fullscreen'); }, []);

  const carregar = useCallback(async (pagina, sc) => {
    const e = est.current;
    if (e.ocupado && pagina > 1) return;
    e.ocupado = true;
    const geracao = pagina === 1 ? ++e.geracao : e.geracao;
    if (pagina === 1) { e.fim = false; setErro(false); }
    let fixo = null;
    const q = new URLSearchParams(window.location.search);
    const rid = q.get('reel'), bid = q.get('bazar');
    if (pagina === 1 && sc === 'foryou' && rid && bid) {
      try {
        const [r, z] = await Promise.all([request('GET', `/bazars/${encodeURIComponent(bid)}/reels/${encodeURIComponent(rid)}`), request('GET', `/bazars/${encodeURIComponent(bid)}`)]);
        const rl = r?.data?.reel || r?.data;
        if (rl) fixo = { ...rl, bazar: z?.data?.bazar || rl.bazar, _kind: 'reel' };
      } catch { /* segue para o feed normal */ }
      e.fixo = rid;
    }
    const [rr, pr] = await Promise.all([
      request('GET', '/reels', { params: { page: pagina, limit: 10, scope: sc } }).catch(() => null),
      request('GET', '/products', { params: { sort: 'sales', page: pagina, limit: 10 } }).catch(() => null),
    ]);
    if (geracao !== est.current.geracao) return; // trocou de separador enquanto carregava
    e.ocupado = false;
    if (!rr && !pr && !fixo) { if (pagina === 1) { setErro(true); setItens([]); } else avisar('Sem ligação — não foi possível carregar mais.', 'warn'); return; }
    const brutos = (rr?.data?.reels || []).length + (pr?.data?.products || []).length;
    let reels = (rr?.data?.reels || []).filter((r) => r.id !== e.fixo).map((r) => ({ ...r, _kind: 'reel' }));
    let produtos = (pr?.data?.products || []).map((x) => ({ ...x, _kind: 'product' }));
    if (sc === 'following') { reels = reels.filter((r) => r.bazar?.isFollowing); produtos = produtos.filter((x) => x.bazar?.isFollowing); }
    const meta = rr?.data?.meta || pr?.data?.meta || {};
    e.fim = brutos === 0 || (meta.pages ? (meta.page || pagina) >= meta.pages : false);
    e.pagina = pagina;
    const novos = (fixo ? [fixo] : []).concat(reels, produtos).filter((x) => !estaOculto(x._kind === 'reel' ? 'REEL' : 'PRODUCT', x.id) && !estaSilenciada(x.bazar?.id));
    setItens((l) => (pagina === 1 ? novos : (l || []).concat(novos.filter((n) => !(l || []).some((y) => y.id === n.id && y._kind === n._kind)))));
  }, []);

  useEffect(() => {
    if (!pronto) return;
    usarUtilizador(user?.id);
    setItens(null); setIndice(0); if (scroll.current) scroll.current.scrollTop = 0;
    carregar(1, escopo);
  }, [escopo, pronto, user?.id, carregar]);

  const visiveis = (itens || []).filter((x) => !escondidas.has(`${x._kind}:${x.id}`) && !escondidas.has(`loja:${x.bazar?.id}`));

  // Um anúncio aprovado do Soko Ads, depois do 3.º reel. Sem anúncio activo não aparece nada.
  const [anuncio, setAnuncio] = useState(null);
  useEffect(() => { request('GET', '/ads/serve').then((r) => setAnuncio(r?.data?.ad || null)).catch(() => {}); }, []);
  const comAnuncio = !!anuncio && visiveis.length > 3;

  useEffect(() => {
    if (!scroll.current || typeof IntersectionObserver === 'undefined') return undefined;
    obs.current = new IntersectionObserver((es) => {
      for (const en of es) if (en.isIntersecting && en.intersectionRatio >= 0.6) setIndice(Number(en.target.dataset.i) || 0);
    }, { root: scroll.current, threshold: [0.6] });
    pista.current?.querySelectorAll('.reel-slide').forEach((el) => obs.current.observe(el));
    return () => obs.current?.disconnect();
  }, [visiveis.length, escopo, comAnuncio]);

  useEffect(() => {
    const e = est.current;
    if (!itens?.length || e.fim || indice < visiveis.length - 3) return undefined;
    const t = setTimeout(() => carregar(e.pagina + 1, escopo), 350);
    return () => clearTimeout(t);
  }, [indice, itens, visiveis.length, escopo, carregar]);

  useEffect(() => {
    const tecla = (ev) => {
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      if (ev.target.closest?.('input,textarea,[role="dialog"]')) return;
      ev.preventDefault();
      const s = scroll.current; if (s) s.scrollTo({ top: s.scrollTop + (ev.key === 'ArrowDown' ? 1 : -1) * s.clientHeight, behavior: 'smooth' });
    };
    const redim = () => { const s = scroll.current; if (s) s.scrollTop = (comAnuncio && indice > 2 ? (Number.isInteger(indice) ? indice + 1 : 3) : indice) * s.clientHeight; };
    document.addEventListener('keydown', tecla); window.addEventListener('resize', redim);
    return () => { document.removeEventListener('keydown', tecla); window.removeEventListener('resize', redim); };
  }, [indice, comAnuncio]);

  const alternarMudo = () => setMudo((m) => { try { localStorage.setItem(CHAVE_MUDO, m ? '0' : '1'); } catch {} return !m; });
  const forcarMudo = useCallback(() => setMudo(true), []);

  async function aSeguir(bazarId) {
    if (!logado) return router.push('/entrar');
    const era = seguidas[bazarId] ?? !!(itens || []).find((x) => x.bazar?.id === bazarId)?.bazar?.isFollowing;
    if (!era) tocar('follow');
    setSeguidas((s) => ({ ...s, [bazarId]: !era }));
    try {
      const d = (await request('POST', `/bazars/${encodeURIComponent(bazarId)}/follow`, { body: {} }))?.data;
      if (d?.following !== undefined) setSeguidas((s) => ({ ...s, [bazarId]: !!d.following }));
    } catch (e) { setSeguidas((s) => ({ ...s, [bazarId]: era })); avisar(e?.message || 'Não foi possível seguir.', 'err'); }
  }
  const mudarEscondida = (chave, sim) => setEscondidas((s) => { const n = new Set(s); if (sim) n.add(chave); else n.delete(chave); return n; });
  const ocultar = {
    item: (tipo, id) => {
      const k = `${tipo === 'REEL' ? 'reel' : 'product'}:${id}`;
      definirOculto(tipo, id, true); mudarEscondida(k, true);
      avisar('Publicação ocultada neste dispositivo.', 'info', null, { acao: { rotulo: 'Anular', aoClicar: () => { definirOculto(tipo, id, false); mudarEscondida(k, false); } } });
    },
    loja: (b, bloqueada = false) => {
      mudarEscondida(`loja:${b.id}`, true);
      if (bloqueada) return;
      silenciar(b.id, b.name);
      avisar(`${b.name || 'Loja'} silenciada. Deixas de ver as publicações desta loja.`, 'info', null, { acao: { rotulo: 'Anular', aoClicar: () => { desilenciar(b.id); mudarEscondida(`loja:${b.id}`, false); } } });
    },
  };
  async function apagar(p) {
    if (!(await confirmar('Apagar esta publicação?', { perigo: true }))) return;
    try {
      await request('DELETE', p._kind === 'reel' ? `/bazars/${encodeURIComponent(p.bazar?.id || '_autor')}/reels/${encodeURIComponent(p.id)}` : `/products/${encodeURIComponent(p.id)}`);
      mudarEscondida(`${p._kind}:${p.id}`, true); avisar('Removido.', 'ok');
    } catch (e) { avisar(e?.message || 'Não foi possível apagar.', 'err'); }
  }

  const centro = { height: '100%', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 20px', gap: 12 };
  const contorno = { color: '#fff', borderColor: 'rgba(255,255,255,.4)' };
  return (
    <div className="pg-body hm" id="view" style={{ padding: 0, maxWidth: 'none', margin: 0 }}>
      <h1 className="sr-only">Reels</h1>
      <div className="reel-topbar">
        <button type="button" className="reel-back-btn" onClick={() => (history.length > 1 ? router.back() : router.push('/'))} aria-label="Voltar"><Icone n="arrowLeft" s={20} w={2} /></button>
        <div className="reel-tabs">
          <button type="button" className={`reel-tab-btn${escopo === 'foryou' ? ' active' : ''}`} onClick={() => setEscopo('foryou')}>Para si</button>
          <button type="button" className={`reel-tab-btn${escopo === 'following' ? ' active' : ''}`} onClick={() => setEscopo('following')}>A seguir</button>
        </div>
        {logado && <button type="button" className="reel-back-btn" onClick={() => router.push('/reels/novo')} aria-label="Criar Reel"><Icone n="plus" s={20} w={2.2} /></button>}
        <button type="button" className="reel-back-btn" onClick={abrirMenuPagina} aria-label="Mais opções"><Pontos /></button>
      </div>
      <div className="reel-scroll" id="reel-scroll" ref={scroll}>
        <div className="reel-track" id="reel-track" ref={pista} style={{ height: visiveis.length ? undefined : '100%' }}>
          {itens === null ? <div style={centro}><span className="spinner" /></div>
            : erro ? <div style={centro}><div>Não foi possível carregar. Verifique a ligação e tente outra vez.</div><button type="button" className="btn btn-ghost btn-sm" style={contorno} onClick={() => { setItens(null); carregar(1, escopo); }}>Tentar outra vez</button></div>
              : !visiveis.length ? (escopo === 'following'
                ? <div style={centro}><div>Ainda não vê nada aqui — segue lojas para ver os reels e produtos delas.</div><button type="button" className="btn btn-ghost btn-sm" style={contorno} onClick={() => setEscopo('foryou')}>Ver Para si</button></div>
                : <div style={centro}>Ainda sem produtos para mostrar aqui.</div>)
                : visiveis.map((p, i) => (
                  <Fragment key={`${p._kind}:${p.id}`}>
                  <Slide p={p} i={i} dist={Math.sign(i - Math.min(indice, visiveis.length - 1)) * Math.ceil(Math.abs(i - Math.min(indice, visiveis.length - 1)))} mudo={mudo} alternarMudo={alternarMudo} forcarMudo={forcarMudo}
                    minha={p.bazar?.id ? !!meuBazar && p.bazar.id === meuBazar.id : !!user && user.id === (p.seller?.id || p.sellerId)} logado={logado} seguir={seguidas[p.bazar?.id] ?? !!p.bazar?.isFollowing} aSeguir={aSeguir} ocultar={ocultar} apagar={apagar} />
                  {comAnuncio && i === 2 && <AnuncioReel ad={anuncio} indice={2.5} activo={indice === 2.5} mudo={mudo} />}
                  </Fragment>
                ))}
        </div>
      </div>
    </div>
  );
}
