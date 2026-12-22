'use client';
import { Fragment, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld, cldPoster, logoDaLoja, mt, timeAgo } from '@/lib/format';
import { parseAnuncio, textoDe } from '@/lib/anuncio-texto';
import { fundoPorId } from '@/lib/post-fundos';
import { avisar } from '@/lib/avisos';
import { enfileirar } from '@/lib/fila-acoes';
import { confirmar } from '@/lib/camadas';
import { definirOculto, silenciar, desilenciar, usarUtilizador, estaOculto, estaSilenciada } from '@/lib/ocultar';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import BotaoSeguir from '@/components/marketplace/BotaoSeguir';
import PartilharFeed from './PartilharFeed';
import Reactores from './Reactores';
import Sondagem from './Sondagem';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import ErrorBoundary from '@/components/ErrorBoundary';

const Comentarios = dynamic(() => import('./Comentarios'), { ssr: false });

// Cartão de feed = feedCardHtml/feedReelCardHtml do www (home.html, ronda 208c): cabeçalho com avatar/nome/etiqueta de tipo/hora + Seguir + ⋯,
// mídia (carrossel com miniaturas, cartão de fundo, sondagem, teaser de Reel), barra de compra, barra de reacções (resumo, gosto, comentários, partilha, guardar)
// e legenda com "Ver mais". Aceita `autor` para publicações de uma pessoa (sem Seguir). Diferenças conhecidas: gosto só 1/0 (sem selector de 7 reacções).
const ETIQUETAS = { 'Promoção': ['percent', 'promo'], 'Novidade': ['sparkle', 'brand'], 'Stock disponível': ['box', 'info'], 'Evento': ['calendar', 'event'] };
const Selo = <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 2.1 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22l-2.4-2.1-3.2.2-1-3L2.7 15.3l.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z" /><path d="M8.5 12.3l2.4 2.4 4.6-4.9" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const COR_GOSTO = '#FF3B5C';

function Legenda({ texto, irPara }) {
  const partes = String(texto || '').split(/((?:^|\s)[@#][\p{L}\p{N}_.]{2,40})/gu);
  return partes.map((p, i) => {
    const m = /^(\s?)([@#])(.+)$/u.exec(p);
    if (!m) return <Fragment key={i}>{p}</Fragment>;
    const [, esp, s, nome] = m;
    return <Fragment key={i}>{esp}<span className={s === '@' ? 'mn-highlight' : 'mn-hashtag'} onClick={(e) => { e.stopPropagation(); irPara(s === '@' ? `/pessoa/${nome}` : `/hashtag/${nome}`); }}>{s}{nome}</span></Fragment>;
  });
}

function Carrossel({ imgs, aoAbrir }) {
  const faixa = useRef(null), [ativa, setAtiva] = useState(0), [razao, setRazao] = useState({});
  const unica = imgs.length === 1;
  const quadro = (u, i) => (
    <div className="fc-img-frame" key={u + i} style={unica && razao[u] ? { aspectRatio: razao[u] } : undefined}>
      <div className="fc-img-bg" style={{ backgroundImage: `url('${cld(u, 120)}')` }} />
      <img decoding="async" src={cld(u, 800)} alt="" loading="lazy" className="fc-img-fg" onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setRazao((o) => ({ ...o, [u]: Math.max(0.8, Math.min(1.91, w / h)).toFixed(3) })); }} onClick={() => aoAbrir(i)} />
    </div>
  );
  if (unica) return <div className="fc-gal-main">{quadro(imgs[0], 0)}</div>;
  return (
    <>
      <div className="fc-gal-main"><div className="fc-carousel-track" ref={faixa} onScroll={(e) => { const t = e.currentTarget; setAtiva(Math.round(t.scrollLeft / (t.clientWidth || 1))); }}>{imgs.map(quadro)}</div></div>
      <div className="fc-gal-thumbs">{imgs.map((u, i) => <button key={u + i} type="button" className={`fc-gal-thumb${i === ativa ? ' on' : ''}`} aria-label={`Foto ${i + 1} de ${imgs.length}`} onClick={(e) => { e.stopPropagation(); faixa.current?.scrollTo({ left: i * faixa.current.clientWidth, behavior: 'smooth' }); setAtiva(i); }}><img src={cld(u, 160)} alt="" loading="lazy" decoding="async" /></button>)}</div>
    </>
  );
}

const BarraCompra = ({ p, baixo, ir }) => p ? (
  <div className={`fc-buy-bar${baixo ? ' fc-buy-bar--under' : ''}`} onClick={(e) => e.stopPropagation()}>
    {baixo ? <div className="fcb-info">{p.name ? <span className="fcb-name">{p.name}</span> : null}<span className="fc-buy-price">{mt(p.price)}</span></div> : <span className="fc-buy-price">{mt(p.price)}</span>}
    <button type="button" className="fc-buy-btn" onClick={(e) => { e.stopPropagation(); ir(`/produto/${p.slug || p.id}`); }}><Icone n="cart" s={baixo ? 18 : 20} w={2.4} /><span>Comprar</span></button>
  </div>
) : null;

export default function CartaoFeed({ it, autor }) {
  const { logado, user } = useSession();
  const router = useRouter();
  const ir = (h) => router.push(h);
  const tipo = it.targetType, id = it.targetId;
  const produto = tipo === 'PRODUCT', reel = tipo === 'REEL';
  const c = produto ? it.product : reel ? it.reel : it.announcement;
  const [meu, setMeu] = useState(Number(it.myReaction) || 0), [nG, setNG] = useState(Number(it.likeCount) || 0), [nC, setNC] = useState(Number(it.commentCount) || 0);
  const [guardado, setGuardado] = useState(!!c?.isFavorite), [verMais, setVerMais] = useState(false);
  const [painel, setPainel] = useState(''), [lb, setLb] = useState(null), [escondido, setEscondido] = useState(false), [seguindo] = useState(!!c?.bazar?.isFollowing);
  const ocupado = useRef(false), motivo = useRef('Conteúdo impróprio');
  if (!c) return null;
  usarUtilizador(user?.id);
  const bazar = c.bazar || {};
  if (escondido || estaOculto(tipo, id) || (!autor && estaSilenciada(bazar.id))) return null;
  const proprio = autor ? !!user && user.id === autor.id : !!user?.bazar && bazar.id === user.bazar.id;
  const { quick, body } = parseAnuncio(produto ? '' : textoDe(c));
  const imgs = produto ? (c.images || []).map((i) => i.url || i) : (c.images?.length ? c.images.map((i) => i.url || i) : c.imageUrl ? [c.imageUrl] : []);
  const imgsReel = reel ? (imgs.length ? imgs : []) : [];
  const poster = reel ? (c.videoUrl ? cldPoster(c.videoUrl, 480) : imgsReel[0] ? cld(imgsReel[0], 480) : '') : '';
  const fundo = !produto && !reel && !imgs.length && c.backgroundId ? fundoPorId(c.backgroundId) : null;
  const longa = body.length > 140;
  const nome = autor ? autor.name : bazar.name, premium = !!(c.seller?.isPremium);
  const hrefAutor = autor ? `/pessoa/${autor.username || autor.id}` : `/loja/${bazar.slug || bazar.id}`;
  const hrefItem = produto ? `/produto/${c.slug || c.id}` : '';
  const ligacao = () => `${window.location.origin}${produto ? `/produto/${c.slug || c.id}` : `/${reel ? 'reels' : 'anuncios'}?${reel ? 'reel' : 'announcement'}=${encodeURIComponent(id)}`}`;
  const pedirLogin = () => { ir(`/entrar?next=${encodeURIComponent(window.location.pathname)}`); };

  async function gostar(forcar) {
    if (!logado) return pedirLogin();
    if (ocupado.current) return; ocupado.current = true;
    const antes = [meu, nG], novo = forcar === 1 ? 1 : meu ? 0 : 1;
    if (forcar === 1 && meu) { ocupado.current = false; return; }
    setMeu(novo); setNG(Math.max(0, nG + (novo ? 1 : -1)));
    try { const d = (await request('POST', `/feed/${tipo}/${encodeURIComponent(id)}/react`, { body: { value: novo } }))?.data || {}; if (d.likeCount != null) setNG(Number(d.likeCount)); if (d.myReaction != null) setMeu(Number(d.myReaction)); }
    catch (e) { if (e?.networkError) { enfileirar(`react:${tipo}-${id}`, 'react', { tipo, id, value: novo }, 'gosto'); avisar('Sem ligação — o gosto vai ser enviado quando a internet voltar.', 'warn', 4000); } else { setMeu(antes[0]); setNG(antes[1]); } }
    ocupado.current = false;
  }
  async function guardar(e) {
    e.stopPropagation(); if (!logado) return pedirLogin();
    const era = guardado; setGuardado(!era);
    try {
      const r = await request('POST', produto ? `/products/${encodeURIComponent(id)}/favorite` : `/feed/${tipo}/${encodeURIComponent(id)}/save`, produto ? undefined : { body: {} });
      const d = r?.data || {}, agora = d.saved ?? d.isSaved ?? d.isFavorite;
      if (typeof agora === 'boolean') setGuardado(agora);
      if (agora && !produto) avisar('Guardado. Vê em Favoritos › Publicações.', 'ok');
    } catch (err) { setGuardado(era); avisar(err?.message || 'Não foi possível guardar.', 'err'); }
  }
  const esconder = () => { setPainel(''); definirOculto(tipo, id, true); setEscondido(true); avisar('Não voltará a ver esta publicação.', 'info', 6000, { acao: { rotulo: 'Anular', aoClicar: () => { definirOculto(tipo, id, false); setEscondido(false); } } }); };
  const silenciarLoja = () => { setPainel(''); silenciar(bazar.id, bazar.name); setEscondido(true); avisar(`${bazar.name || 'Loja'} silenciada.`, 'info', 6000, { acao: { rotulo: 'Anular', aoClicar: () => { desilenciar(bazar.id); setEscondido(false); } } }); };
  const copiar = async () => { setPainel(''); try { await navigator.clipboard.writeText(ligacao()); avisar('Ligação copiada.', 'ok'); } catch { avisar('Não foi possível copiar.', 'err'); } };
  async function denunciar() {
    try { await request('POST', '/reports', { body: { type: tipo, targetId: id, reason: motivo.current, description: '' } }); setPainel(''); avisar('Denúncia enviada. Obrigado.', 'ok'); } catch (err) { avisar(err?.message || 'Não foi possível enviar.', 'err'); }
  }
  async function apagar() {
    setPainel('');
    if (!(await confirmar('Apagar esta publicação? Não pode ser desfeita.', { perigo: true }))) return;
    try { await request('DELETE', `/${reel ? 'reels' : 'announcements'}/${encodeURIComponent(id)}`); setEscondido(true); avisar('Publicação apagada.', 'ok'); } catch (err) { avisar(err?.message || 'Não foi possível apagar.', 'err'); }
  }

  const duplo = () => gostar(1);
  const carrinhoBaixo = !produto && !imgs.length && !reel && c.product;
  const quickBadges = quick.length ? (
    <div className="fc-tag-badges">{quick.slice(0, 3).map((t) => { const [ic, v] = ETIQUETAS[t] || ['tag', 'mute']; return <span key={t} className={`bz-tag bz-tag--${v}`}><Icone n={ic} s={12} w={2.2} />{t}</span>; })}{quick.length > 3 ? <span className="bz-tag bz-tag--mute" title={quick.slice(3).join(', ')}>+{quick.length - 3}</span> : null}</div>
  ) : null;

  return (
    <div className="card feed-card anim-item" id={`feed-${tipo}-${id}`} style={{ padding: 0, overflow: 'hidden' }}>
      <div className="fc-post-header" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}>
        <span className="tap-fx" style={{ cursor: 'pointer', display: 'flex', position: 'relative' }} onClick={() => ir(hrefAutor)}>
          <AvatarLoja nome={nome} size={38} foto={autor ? autor.foto : logoDaLoja(bazar)} verificada={false} /><span className="online-dot" />
        </span>
        <div className="u-flex1-min0">
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <strong className="fc-name" style={{ cursor: 'pointer' }} onClick={() => ir(hrefAutor)}>{nome}</strong>
            {premium ? <span className="fc-verified" title="Loja Premium">{Selo}</span> : null}
          </div>
          <div style={{ fontSize: 11, color: 'var(--t4)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
            {produto ? <><span className="fc-type-tag fc-type-tag--product">Produto</span><span className="fc-dot">·</span></> : reel ? <><span className="fc-type-tag fc-type-tag--post">Reel</span><span className="fc-dot">·</span></> : null}
            <span>{timeAgo(it.createdAt || c.createdAt)}</span>
          </div>
        </div>
        {it.sharedByMe ? <span style={{ fontSize: 11, color: 'var(--b-600)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3, marginRight: 4 }}><Icone n="share" s={12} w={2} /> Partilhaste</span> : null}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {!proprio && !autor && bazar.id ? <BotaoSeguir bazarId={bazar.id} seguindo={seguindo} /> : null}
          <button type="button" className="btn btn-ghost btn-xs" aria-label="Mais opções" style={{ padding: '4px 6px' }} onClick={() => setPainel('menu')}><Icone n="more" s={18} w={2} /></button>
        </div>
      </div>
      {!produto ? quickBadges : null}

      {produto && imgs.length ? (
        <div className="fc-carousel u-relative" onDoubleClick={duplo}>
          <Carrossel imgs={imgs} aoAbrir={() => ir(hrefItem)} />
          <button className="feed-quick-like" title="Gostei" onClick={(e) => { e.stopPropagation(); duplo(); }}><Icone n="plus" s={18} w={2.6} /></button>
          <div className="fc-shop-card" onClick={(e) => { e.stopPropagation(); ir(hrefItem); }}>
            <div className="fc-shop-thumb"><img loading="lazy" decoding="async" src={cld(imgs[0], 120)} alt={c.name} /></div>
            <div className="fc-shop-info"><b>{c.name}</b><span>{bazar.name}</span></div><div className="fc-shop-price">{mt(c.price)}</div>
          </div>
        </div>
      ) : reel ? (
        <>
          {poster ? (
            <div className="fc-reel-teaser" onClick={() => ir(`/reels?reel=${encodeURIComponent(c.id)}&bazar=${encodeURIComponent(bazar.id || '')}`)}>
              <img decoding="async" src={poster} alt={c.text || ''} loading="lazy" /><div className="fc-reel-teaser-scrim" />
              <span className="fc-reel-teaser-play"><svg viewBox="0 0 24 24" fill="currentColor" width="26" height="26" aria-hidden="true"><polygon points="7 4 20 12 7 20" /></svg></span>
              <span className="fc-reel-teaser-badge"><Icone n="play" s={13} w={2.6} /> Reel</span>
              {!c.videoUrl && imgsReel.length > 1 ? <span className="fc-reel-teaser-count">{imgsReel.length} fotos</span> : null}
              <span className="fc-reel-teaser-cta">Toque para assistir</span>
            </div>
          ) : null}
          <BarraCompra p={c.product} baixo ir={ir} />
        </>
      ) : imgs.length ? (
        <div className="fc-carousel u-relative" onDoubleClick={duplo}>
          <Carrossel imgs={imgs} aoAbrir={(i) => setLb({ imgs, i })} />
          <button className="feed-quick-like" title="Gostei" onClick={(e) => { e.stopPropagation(); duplo(); }}><Icone n="plus" s={18} w={2.6} /></button>
          {c.product ? <BarraCompra p={c.product} ir={ir} /> : null}
        </div>
      ) : fundo ? (
        <div className="u-relative" onDoubleClick={duplo}>
          <div className="post-bg-card" style={{ background: fundo.css, minHeight: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '28px 22px', textAlign: 'center' }}><p style={{ color: '#fff', fontFamily: 'var(--f-strong)', fontWeight: 700, fontSize: 'clamp(18px,5vw,26px)', lineHeight: 1.35, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: 0, textShadow: '0 1px 3px rgba(0,0,0,.25)' }}>{body}</p></div>
          <button className="feed-quick-like" title="Gostei" onClick={(e) => { e.stopPropagation(); duplo(); }}><Icone n="plus" s={18} w={2.6} /></button>
        </div>
      ) : c.poll ? <Sondagem poll={c.poll} /> : null}
      {carrinhoBaixo ? <BarraCompra p={c.product} baixo ir={ir} /> : null}

      <div className="fc-reactions-wrap">
        <button type="button" className={`fc-sum-row${nG > 0 ? '' : ' is-empty'}`} title="Ver quem reagiu" onClick={(e) => { e.stopPropagation(); setPainel('quem'); }}>
          <span className="fc-sum-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill={COR_GOSTO} aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg></span>
          <span className="fc-sum-n">{nG > 0 ? nG : ''}</span>
        </button>
        <div className="fc-reactions-row">
          <button className={`fc-r-item feed-like-btn${meu ? ' liked' : ''}`} style={meu ? { color: COR_GOSTO } : undefined} title={meu ? 'Adoro' : 'Gostar'} aria-pressed={!!meu} onClick={(e) => { e.stopPropagation(); gostar(); }}>
            <span style={{ display: 'inline-flex' }}><svg width="21" height="21" viewBox="0 0 24 24" fill={meu ? COR_GOSTO : 'none'} stroke={meu ? COR_GOSTO : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg></span>
            <span style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); setPainel('quem'); }}>{nG}</span>
          </button>
          {reel && c.allowComments === false
            ? <button className="fc-r-item" disabled title="O autor desligou os comentários" style={{ opacity: 0.4, cursor: 'default' }}><Icone n="chat" s={21} w={2} /> <span>0</span></button>
            : <button className="fc-r-item" title="Comentar" onClick={() => setPainel('coment')}><Icone n="chat" s={21} w={2} /> <span>{nC}</span></button>}
          <PartilharFeed tipo={tipo} id={id} slug={c.slug} titulo={c.name || nome} contagem={Number(it.shareCount) || 0} classe="fc-r-item" />
          <button className={`fc-r-item fc-r-save${guardado ? ' saved' : ''}`} onClick={guardar} title="Guardar"><svg width="21" height="21" viewBox="0 0 24 24" fill={guardado ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg></button>
        </div>
      </div>

      <div className="fc-caption-block" style={{ padding: '2px 14px 2px' }}>
        {produto || fundo ? null : body ? (
          <>
            <p className={`fc-caption${longa && !verMais ? ' truncated' : ''}`} style={{ fontSize: 14, color: 'var(--t2)', whiteSpace: 'pre-wrap', margin: 0, overflowWrap: 'anywhere' }}><Legenda texto={body} irPara={ir} /></p>
            {longa ? <button className="fc-caption-more" onClick={() => setVerMais((v) => !v)}>{verMais ? 'Ver menos' : 'Ver mais'}</button> : null}
          </>
        ) : null}
      </div>
      <div style={{ padding: '6px 14px 4px', display: 'flex', flexDirection: 'column', gap: 3 }} />

      {painel === 'quem' && <Reactores tipo={tipo} id={id} fechar={() => setPainel('')} />}
      {painel === 'coment' && <ErrorBoundary nome="comentarios" compacto><Comentarios tipo={tipo} id={id} aoMudarTotal={setNC} fechar={() => setPainel('')} /></ErrorBoundary>}
      {painel === 'menu' && (
        <Camada fechar={() => setPainel('')} titulo="Mais opções">
          <div className="u-flex-col-g9">
            {!proprio ? <button type="button" className="btn btn-ghost btn-block" onClick={esconder}><Icone n="eyeOff" s={17} w={1.8} /> Não tenho interesse</button> : null}
            {!proprio && !autor && bazar.id ? <button type="button" className="btn btn-ghost btn-block" onClick={silenciarLoja}><Icone n="bellOff" s={17} w={1.8} /> Silenciar esta loja</button> : null}
            <button type="button" className="btn btn-ghost btn-block" onClick={copiar}><Icone n="link" s={17} w={1.8} /> Copiar ligação</button>
            {proprio && !produto ? <button type="button" className="btn btn-danger btn-block" onClick={apagar}><Icone n="close" s={17} w={1.8} /> Apagar publicação</button> : null}
            {!proprio ? <button type="button" className="btn btn-danger btn-block" onClick={() => setPainel('denuncia')}><Icone n="flag" s={17} w={1.8} /> Denunciar</button> : null}
          </div>
        </Camada>
      )}
      {painel === 'denuncia' && (
        <Camada fechar={() => setPainel('')} titulo="Denunciar">
          <div className="u-flex-col-g9">
            {['Conteúdo impróprio', 'Fraude ou burla', 'Spam', 'Outro'].map((m) => <label key={m} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 2px' }}><input type="radio" name={`rp-${id}`} defaultChecked={m === 'Conteúdo impróprio'} onChange={() => { motivo.current = m; }} /> {m}</label>)}
            <button type="button" className="btn btn-danger btn-block" onClick={denunciar}>Enviar denúncia</button>
          </div>
        </Camada>
      )}
      {lb && <Camada fechar={() => setLb(null)} titulo={nome}><img src={cld(lb.imgs[lb.i], 1600)} alt="" style={{ width: '100%', borderRadius: 12 }} /></Camada>}
    </div>
  );
}
