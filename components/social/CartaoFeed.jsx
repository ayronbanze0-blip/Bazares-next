'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { cld, cldPoster, logoDaLoja, mt, timeAgo } from '@/lib/format';
import { parseAnuncio, textoDe } from '@/lib/anuncio-texto';
import { fundoPorId } from '@/lib/post-fundos';
import { avisar } from '@/lib/avisos';
import { useMeuBazar } from '@/lib/meu-bazar';
import { copiarLigacao, guardarFoto, origemPublica } from '@/lib/partilhar';
import { reacaoPorValor } from '@/lib/reacoes';
import { Glifo, Explosao, useReaccao, usePressaoReaccao } from './Reaccao';
import { FolhaItens, FolhaDenuncia, FolhaBloquear } from './Moderacao';
import { abrirOpcoesPost } from '@/components/FolhasPost';
import { confirmar } from '@/lib/camadas';
import { definirOculto, silenciar, desilenciar, usarUtilizador, estaOculto, estaSilenciada } from '@/lib/ocultar';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import { ChatAvatar } from './chat-ui';
import SeguirPessoa from './SeguirPessoa';
import BotaoSeguir from '@/components/marketplace/BotaoSeguir';
import PartilharFeed from './PartilharFeed';
import VisorPost from './VisorPost';
import PreviaComentarios from './PreviaComentarios';
import TextoRico, { separarHashtags, ChipsHashtags } from './TextoRico';
import Reactores from './Reactores';
import Sondagem from './Sondagem';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import SeloSoko from '@/components/ecossistema/SeloSoko';
import { eServico } from '@/lib/categorias';
import ErrorBoundary from '@/components/ErrorBoundary';

const Comentarios = dynamic(() => import('./Comentarios'), { ssr: false });


// Cartão de feed = feedCardHtml/feedReelCardHtml do www (home.html, ronda 208c): cabeçalho com avatar/nome/etiqueta de tipo/hora + Seguir + ⋯,
// mídia (carrossel com miniaturas, cartão de fundo, sondagem, teaser de Reel), barra de compra, barra de reacções (resumo, gosto, comentários, partilha, guardar)
// e legenda com "Ver mais". Aceita `autor` para publicações de uma pessoa (sem Seguir).
const ETIQUETAS = { 'Promoção': ['percent', 'promo'], 'Novidade': ['sparkle', 'brand'], 'Stock disponível': ['box', 'info'], 'Evento': ['calendar', 'event'] };
const Selo = <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 2.1 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22l-2.4-2.1-3.2.2-1-3L2.7 15.3l.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z" /><path d="M8.5 12.3l2.4 2.4 4.6-4.9" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function Carrossel({ imgs, aoAbrir, aoDuplo }) {
  const espera = useRef(null); // um toque abre; dois gostam (como no Instagram)
  const tocarFoto = (e, i) => {
    e.stopPropagation();
    if (espera.current) { clearTimeout(espera.current); espera.current = null; aoDuplo?.(); return; }
    espera.current = setTimeout(() => { espera.current = null; aoAbrir(i); }, 260);
  };
  const faixa = useRef(null), [ativa, setAtiva] = useState(0), [razao, setRazao] = useState({});
  const unica = imgs.length === 1;
  const quadro = (u, i) => (
    <div className="fc-img-frame" key={u + i} style={unica && razao[u] ? { aspectRatio: razao[u] } : undefined}>
      <div className="fc-img-bg" style={{ backgroundImage: `url('${cld(u, 120)}')` }} />
      <img decoding="async" src={cld(u, 800)} alt="" loading="lazy" className="fc-img-fg" onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setRazao((o) => ({ ...o, [u]: Math.max(0.8, Math.min(1.91, w / h)).toFixed(3) })); }} onClick={(e) => tocarFoto(e, i)} />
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
    <button type="button" className="fc-buy-btn" onClick={(e) => { e.stopPropagation(); ir(`/produto/${p.slug || p.id}`); }}><Icone n="cart" s={baixo ? 18 : 20} w={2.4} /><span>{eServico(p.category) ? 'Contratar' : 'Comprar'}</span></button>
  </div>
) : null;

export default function CartaoFeed({ it, autor }) {
  const { logado, user } = useSession();
  const router = useRouter();
  const ir = (h) => router.push(h);
  const tipo = it.targetType, id = it.targetId;
  const produto = tipo === 'PRODUCT', reel = tipo === 'REEL';
  const c = produto ? it.product : reel ? it.reel : it.announcement;
  const { meu, total: nG, reagir } = useReaccao(it.targetType, it.targetId, it.myReaction, it.likeCount, () => router.push('/entrar'));
  const pressao = usePressaoReaccao(reagir);
  const meuBazar = useMeuBazar();
  const [burst, setBurst] = useState(0);
  const [nC, setNC] = useState(Number(it.commentCount) || 0);
  const [guardado, setGuardado] = useState(!!c?.isFavorite), [verMais, setVerMais] = useState(false);
  const [versaoC, setVersaoC] = useState(0);
  const [painel, setPainel] = useState(''), [lb, setLb] = useState(null), [escondido, setEscondido] = useState(false), [seguindo, setSeguindo] = useState(!!c?.bazar?.isFollowing);
    if (!c) return null;
  usarUtilizador(user?.id);
  const bazar = c.bazar || {};
  if (escondido || estaOculto(tipo, id) || (!autor && estaSilenciada(bazar.id))) return null;
  const proprio = autor ? !!user && user.id === autor.id : bazar.id ? !!meuBazar && bazar.id === meuBazar.id : !!user && user.id === (c.seller?.id || c.sellerId);
  const { quick, body } = parseAnuncio(produto ? '' : textoDe(c));
  const imgs = produto ? (c.images || []).map((i) => i.url || i) : (c.images?.length ? c.images.map((i) => i.url || i) : c.imageUrl ? [c.imageUrl] : []);
  const imgsReel = reel ? (imgs.length ? imgs : []) : [];
  const poster = reel ? (c.videoUrl ? cldPoster(c.videoUrl, 480) : imgsReel[0] ? cld(imgsReel[0], 480) : '') : '';
  const fundo = !produto && !reel && !imgs.length && c.backgroundId ? fundoPorId(c.backgroundId) : null;
  const { corpo: legenda, tags: chips } = separarHashtags(body);
  const longa = legenda.length > 140;
  const nome = autor ? autor.name : bazar.name, premium = !!(c.seller?.isPremium);
  const hrefAutor = autor ? `/pessoa/${autor.username || autor.id}` : bazar.id ? `/loja/${bazar.slug || bazar.id}` : `/pessoa/${c.seller?.id || c.sellerId}`;
  const hrefItem = produto ? `/produto/${c.slug || c.id}` : '';
  const ligacao = () => `${window.location.origin}${produto ? `/produto/${c.slug || c.id}` : `/${reel ? 'reels' : 'anuncios'}?${reel ? 'reel' : 'announcement'}=${encodeURIComponent(id)}`}`;
  const pedirLogin = () => { ir(`/entrar?next=${encodeURIComponent(window.location.pathname)}`); };

  const duplo = () => { if (!logado) return pedirLogin(); setBurst((n) => n + 1); reagir(1, true); };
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
  const sellerId = c.seller?.id || c.sellerId || '';
  async function adicionarAmigo() {
    setPainel(''); if (!logado) return pedirLogin();
    try { await request('POST', `/friends/request/${encodeURIComponent(sellerId)}`, { body: {} }); avisar('Pedido de amizade enviado.', 'ok'); } catch (err) { avisar(err?.message || 'Não foi possível enviar o pedido.', 'err'); }
  }
  const urlPublica = () => `${origemPublica()}${produto ? `/produto/${c.slug || c.id}` : reel ? `/loja/${bazar.slug || bazar.id}` : `/?announcement=${encodeURIComponent(id)}`}`;
  async function apagar() {
    if (!(await confirmar('Apagar esta publicação? Não pode ser desfeita.', { perigo: true }))) return;
    const rota = produto ? `/products/${encodeURIComponent(id)}` : `/bazars/${encodeURIComponent(bazar.id || '_autor')}/${reel ? 'reels' : 'announcements'}/${encodeURIComponent(id)}`;
    try { await request('DELETE', rota); setEscondido(true); avisar('Removido.', 'ok'); } catch (err) { avisar(err?.message || 'Não foi possível apagar.', 'err'); }
  }
  async function deixarDeSeguir() {
    try { await request('POST', `/bazars/${encodeURIComponent(bazar.id)}/follow`, { body: {} }); setSeguindo(false); avisar('Deixaste de seguir esta loja.', 'ok'); } catch (err) { avisar(err?.message || 'Não foi possível.', 'err'); }
  }
  const editar = produto ? `/meus-produtos/${id}/editar` : reel ? `/reels/${id}/editar` : `/anuncios/${id}/editar`;
  const foto = reel ? '' : (imgs[0] || '');
  const grupos = proprio
    ? [[
      { ico: 'eye', label: 'Ver publicação', run: () => window.location.assign(urlPublica()) },
      { ico: 'link', label: 'Partilhar', run: () => copiarLigacao(urlPublica()) },
      { ico: 'settings', label: 'Editar', run: () => ir(editar) },
    ], [{ ico: 'close', label: 'Apagar', danger: true, run: apagar }]]
    : [[
      seguindo && bazar.id && { ico: 'userMinus', label: 'Deixar de seguir', run: deixarDeSeguir },
      !bazar.id && sellerId && { ico: 'userPlus', label: 'Adicionar amigo', run: adicionarAmigo },
      { ico: 'eyeOff', label: 'Não quero ver isto', run: esconder },
      !autor && bazar.id && { ico: 'bellOff', label: 'Silenciar esta loja', run: silenciarLoja },
      foto && { ico: 'image', label: 'Guardar foto', run: () => guardarFoto(foto) },
      { ico: 'link', label: 'Copiar ligação', run: () => copiarLigacao(urlPublica()) },
      sellerId && { ico: 'slash', label: bazar.id ? 'Bloquear loja' : 'Bloquear pessoa', danger: true, run: () => (logado ? setPainel('bloquear') : pedirLogin()) },
    ], [{ ico: 'flag', label: `Denunciar ${produto ? 'produto' : reel ? 'reel' : 'publicação'}`, danger: true, run: () => (logado ? setPainel('denuncia') : pedirLogin()) }]];

  const carrinhoBaixo = !produto && !imgs.length && !reel && c.product;
  const quickBadges = quick.length ? (
    <div className="fc-tag-badges">{quick.slice(0, 3).map((t) => { const [ic, v] = ETIQUETAS[t] || ['tag', 'mute']; return <span key={t} className={`bz-tag bz-tag--${v}`}><Icone n={ic} s={12} w={2.2} />{t}</span>; })}{quick.length > 3 ? <span className="bz-tag bz-tag--mute" title={quick.slice(3).join(', ')}>+{quick.length - 3}</span> : null}</div>
  ) : null;

  const cabecalho = (
    <div className="fc-post-header" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}>
      <span className="tap-fx" style={{ cursor: 'pointer', display: 'flex', position: 'relative' }} onClick={() => ir(hrefAutor)}>
        {autor || !bazar.id ? <ChatAvatar nome={nome} size={38} foto={autor ? autor.foto : logoDaLoja(bazar)} /> : <AvatarLoja nome={nome} size={38} foto={logoDaLoja(bazar)} verificada={false} />}<span className="online-dot" />
      </span>
      <div className="u-flex1-min0">
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <strong className="fc-name" style={{ cursor: 'pointer' }} onClick={() => ir(hrefAutor)}>{nome}</strong>
          <SeloSoko id={autor ? autor.id : c.seller?.id || c.sellerId || bazar.sellerId} />
          {premium ? <span className="fc-verified" title="Loja Premium">{Selo}</span> : null}
        </div>
        <div style={{ fontSize: 11, color: 'var(--t4)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
          {produto ? <><span className="fc-type-tag fc-type-tag--product">Produto</span><span className="fc-dot">·</span></> : reel ? <><span className="fc-type-tag fc-type-tag--post">Reel</span><span className="fc-dot">·</span></> : null}
          <span>{timeAgo(it.createdAt || c.createdAt)}</span>
        </div>
      </div>
      {it.sharedByMe ? <span style={{ fontSize: 11, color: 'var(--b-600)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3, marginRight: 4 }}><Icone n="share" s={12} w={2} /> Partilhaste</span> : null}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {!proprio && !autor && bazar.id ? <BotaoSeguir key={String(seguindo)} bazarId={bazar.id} seguindo={seguindo} /> : null}
        {!proprio && !autor && !bazar.id && sellerId ? <SeguirPessoa userId={sellerId} /> : null}
        <button type="button" className="btn-kebab" aria-label="Mais opções" onClick={(e) => { e.stopPropagation(); setPainel('menu'); }}>{proprio ? <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" /></svg> : <Icone n="more" s={18} w={2} />}</button>
      </div>
    </div>
  );
  const reaccoes = (
    <div className="fc-reactions-wrap">
      <button type="button" className={`fc-sum-row${nG > 0 ? '' : ' is-empty'}`} title="Ver quem reagiu" onClick={(e) => { e.stopPropagation(); setPainel('quem'); }}>
        <span className="fc-sum-ico"><Glifo valor={meu || 2} tamanho={16} /></span>
        <span className="fc-sum-n">{nG > 0 ? nG : ''}</span>
      </button>
      <div className="fc-reactions-row">
        <button type="button" className={`fc-r-item feed-like-btn${meu ? ' liked' : ''}`} data-reaction={meu} style={meu ? { color: reacaoPorValor(meu)?.color } : undefined} title={reacaoPorValor(meu)?.label || 'Adoro'} aria-pressed={!!meu} {...pressao.props}>
          <span style={{ display: 'inline-flex' }}><Glifo valor={meu} tamanho={21} vivo /></span>
          <span data-like-count={`feed-${tipo}-${id}`} style={{ cursor: 'pointer' }} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setPainel('quem'); }}>{nG}</span>
        </button>
        {reel && c.allowComments === false
          ? <button className="fc-r-item" disabled title="O autor desligou os comentários" style={{ opacity: 0.4, cursor: 'default' }}><Icone n="chat" s={21} w={2} /> <span>0</span></button>
          : <button className="fc-r-item" title="Comentar" onClick={() => setPainel('coment')}><Icone n="chat" s={21} w={2} /> <span>{nC}</span></button>}
        <PartilharFeed tipo={tipo} id={id} slug={c.slug} titulo={c.name || nome} contagem={Number(it.shareCount) || 0} classe="fc-r-item" />
        <button className={`fc-r-item fc-r-save${guardado ? ' saved' : ''}`} onClick={guardar} title="Guardar"><svg width="21" height="21" viewBox="0 0 24 24" fill={guardado ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg></button>
      </div>
    </div>
  );
  const blocoLegenda = (
    <div className="fc-caption-block" style={{ padding: '2px 14px 2px' }}>
      {produto || fundo ? null : body ? (
        <>
          {legenda ? <p className={`fc-caption${longa && !verMais ? ' truncated' : ''}`} style={{ fontSize: 14, color: 'var(--t2)', whiteSpace: 'pre-wrap', margin: 0, overflowWrap: 'anywhere' }}><TextoRico texto={legenda} /></p> : null}
          {longa ? <button className="fc-caption-more" onClick={() => setVerMais((v) => !v)}>{verMais ? 'Ver menos' : 'Ver mais'}</button> : null}
          <ChipsHashtags tags={chips} />
        </>
      ) : null}
    </div>
  );

  return (
    <div className="card feed-card anim-item" id={`feed-${tipo}-${id}`} style={{ padding: 0, overflow: 'hidden' }}>
      {cabecalho}
      {!produto ? quickBadges : null}

      {produto && imgs.length ? (
        <div className="fc-carousel u-relative">
          <Carrossel imgs={imgs} aoDuplo={duplo} aoAbrir={() => ir(hrefItem)} />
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
              <span className="fc-reel-teaser-play"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3" fill="#fff" stroke="none" /></svg></span>
              <span className="fc-reel-teaser-badge"><Icone n="video" s={13} w={2.6} /> Reel</span>
              {!c.videoUrl && imgsReel.length > 1 ? <span className="fc-reel-teaser-count">{imgsReel.length} fotos</span> : null}
              <span className="fc-reel-teaser-cta">Toque para assistir</span>
            </div>
          ) : null}
          <BarraCompra p={c.product} baixo ir={ir} />
        </>
      ) : imgs.length ? (
        <div className="fc-carousel u-relative">
          <Carrossel imgs={imgs} aoDuplo={duplo} aoAbrir={(i) => setLb({ imgs, i })} />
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

      <Explosao chave={burst} valor={meu || 1} />
      {reaccoes}

      {blocoLegenda}
      <PreviaComentarios tipo={tipo} id={id} total={nC} versao={versaoC} abrir={() => setPainel('coment')} />

      {painel === 'coment' && <ErrorBoundary nome="comentarios" compacto><Comentarios tipo={tipo} id={id} dono={proprio} reaccao={{ meu, reagir }} aoMudarTotal={setNC} fechar={() => { setPainel(''); setVersaoC((v) => v + 1); }} /></ErrorBoundary>}
      {painel === 'quem' && <Reactores tipo={tipo} id={id} fechar={() => setPainel('')} />}
      {pressao.selector}
      {painel === 'menu' && <FolhaItens grupos={[...grupos, [{ ico: 'link', label: 'Guardar e mais', run: () => abrirOpcoesPost({ url: urlPublica(), nome: bazar?.name, slug: bazar?.slug }) }]]} Icone={Icone} fechar={() => setPainel((p) => (p === 'menu' ? '' : p))} />}
      {painel === 'denuncia' && <FolhaDenuncia tipo={produto ? 'PRODUCT' : reel ? 'REEL' : 'ANNOUNCEMENT'} id={id} fechar={() => setPainel('')} />}
      {painel === 'bloquear' && <FolhaBloquear userId={sellerId} fechar={() => setPainel('')} feito={() => setEscondido(true)} />}
      {lb && <VisorPost imagens={lb.imgs} inicio={lb.i} fechar={() => setLb(null)}>{cabecalho}{reaccoes}{blocoLegenda}</VisorPost>}
    </div>
  );
}
