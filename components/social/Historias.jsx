'use client';
import { eServico } from '@/lib/categorias';
import Cadeia from '@/components/descoberta/Cadeia';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useMeuBazar } from '@/lib/meu-bazar';
import { cld, logoDaLoja, mt, timeAgo } from '@/lib/format';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import Icone from '@/components/Icone';
import { ChatAvatar } from './chat-ui';
import Camada from '@/components/ui/Camada';
import { FolhaItens, FolhaDenuncia, FolhaBloquear } from './Moderacao';
import { bloquear, libertar } from '@/lib/scroll-lock';
import { confirmar } from '@/lib/camadas';
import { avisar } from '@/lib/avisos';
import { copiarLigacao, guardarFoto, origemPublica, partilharLigacao } from '@/lib/partilhar';
import { selo } from '@/lib/reacoes';

// Histórias = loadStories/renderStoriesBar/openStoryViewer do vanilla (js/app.js).
const DURACAO = 5000;
// As mesmas reacções rápidas do vanilla (STORY_QUICK_REACTIONS), escritas como códigos Unicode.
const RAPIDAS = [['\u2764\uFE0F', 1], ['\u{1F602}', 3], ['\u{1F62E}', 4], ['\u{1F622}', 5], ['\u{1F525}', 'fire'], ['\u{1F44F}', 7]];
const matiz = (n = '') => [...n].reduce((h, c, i) => (h + c.charCodeAt(0) * (i + 3)) % 360, 0);
const capaDe = (g) => (g.stories.find((s) => !s.seen && s.imageUrl) || g.stories.find((s) => s.imageUrl))?.imageUrl || null;
let somDesligado = false; // vale para todas as histórias da sessão, como _storyMuted

function Visualizador({ grupos, inicio, meuBazarId, fechar, sairPara, marcarVisto, removido }) {
  const { logado, user } = useSession();
  const [pos, setPos] = useState(() => ({ g: inicio, i: Math.max(0, grupos[inicio].stories.findIndex((s) => !s.seen)) }));
  const [segurar, setSegurar] = useState(false);
  const [escrever, setEscrever] = useState(false);
  const [folha, setFolha] = useState(null); // menu | vistas | denuncia | bloquear | confirmar
  const [vistas, setVistas] = useState(null);
  const [carregada, setCarregada] = useState(null);
  const [mudo, setMudo] = useState(somDesligado);
  const [prog, setProg] = useState(0);
  const [resp, setResp] = useState('');
  const [enviado, setEnviado] = useState(null);
  const grupo = grupos[pos.g], h = grupo?.stories[Math.min(pos.i, (grupo?.stories.length || 1) - 1)];
  const gesto = useRef(null);
  const video = useRef(null), jaVistas = useRef(new Set()), restante = useRef(DURACAO), premir = useRef(null), segurou = useRef(false), ignorar = useRef(false);
  const pausa = segurar || escrever || !!folha;
  const pronta = !!h && (!!h.videoUrl || !h.imageUrl || carregada === h.id);
  const minha = !!((grupo?.bazar?.id && grupo.bazar.id === meuBazarId) || (user?.id && [grupo?.seller?.id, grupo?.user?.id, grupo?.userId, grupo?.bazar?.ownerId, grupo?.bazar?.userId].includes(user.id)));

  const seguinte = useCallback(() => {
    setPos((p) => {
      if (p.i < grupos[p.g].stories.length - 1) return { g: p.g, i: p.i + 1 };
      if (p.g < grupos.length - 1) return { g: p.g + 1, i: 0 };
      queueMicrotask(fechar); return p;
    });
  }, [grupos, fechar]);
  const anterior = useCallback(() => setPos((p) => (p.i > 0 ? { g: p.g, i: p.i - 1 } : p.g > 0 ? { g: p.g - 1, i: grupos[p.g - 1].stories.length - 1 } : p)), [grupos]);

  useEffect(() => { restante.current = DURACAO; setProg(0); }, [h?.id]);
  // Os 5 s só contam com a foto já no ecrã; em vídeo avança no "ended".
  useEffect(() => {
    if (!h || h.videoUrl || pausa || !pronta) return;
    const t0 = Date.now(), t = setTimeout(seguinte, restante.current);
    return () => { clearTimeout(t); restante.current = Math.max(300, restante.current - (Date.now() - t0)); };
  }, [h, pausa, pronta, seguinte]);

  useEffect(() => {
    const v = video.current; if (!v) return;
    if (pausa) { v.pause(); return; }
    v.muted = somDesligado;
    v.play().catch(() => { if (!v.muted) { v.muted = true; somDesligado = true; setMudo(true); v.play().catch(() => {}); } });
  }, [h?.id, pausa]);

  useEffect(() => {
    if (!h || jaVistas.current.has(h.id)) return;
    jaVistas.current.add(h.id);
    marcarVisto(h.id);
    if (logado) request('POST', `/stories/${encodeURIComponent(h.id)}/view`, { body: {} }).catch(() => {});
  }, [h, logado, marcarVisto]);

  useEffect(() => { bloquear(); return libertar; }, []);
  useEffect(() => {
    const k = (e) => { if (folha || e.target?.tagName === 'INPUT') return; if (e.key === 'Escape') fechar(); else if (e.key === 'ArrowRight') seguinte(); else if (e.key === 'ArrowLeft') anterior(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [folha, fechar, seguinte, anterior]);

  // Gestos do vanilla: deslizar para baixo fecha; para os lados muda de loja.
  const irGrupo = (d) => { const g = pos.g + d; if (g >= 0 && g < grupos.length) setPos({ g, i: 0 }); else if (d > 0) fechar(); else anterior(); };
  const gIni = (e) => { gesto.current = null; if (folha || e.touches.length !== 1 || !e.currentTarget.contains(e.target) || e.target.closest('input,textarea')) return; gesto.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, modo: '', el: e.currentTarget }; };
  const gMov = (e) => {
    const a = gesto.current; if (!a) return;
    const dx = e.touches[0].clientX - a.x, dy = e.touches[0].clientY - a.y;
    if (!a.modo) {
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      a.modo = Math.abs(dy) > Math.abs(dx) && dy > 0 ? 'baixo' : Math.abs(dx) > Math.abs(dy) ? 'lado' : 'nada';
      clearTimeout(premir.current); ignorar.current = true; if (a.modo === 'baixo') setSegurar(true);
    }
    if (a.modo === 'baixo') { a.el.style.transform = `translateY(${Math.max(0, dy)}px) scale(${Math.max(0.88, 1 - dy / 1600)})`; a.el.style.opacity = String(Math.max(0.35, 1 - dy / 520)); }
  };
  const gFim = (e) => {
    const a = gesto.current; gesto.current = null; if (!a) return;
    const t = e.changedTouches[0], dx = t.clientX - a.x, dy = t.clientY - a.y;
    if (a.modo === 'baixo') { if (dy > 120) return fechar(); a.el.style.transform = ''; a.el.style.opacity = ''; setSegurar(false); }
    else if (a.modo === 'lado' && Math.abs(dx) > 70) irGrupo(dx < 0 ? 1 : -1);
  };

  if (!h) return null;
  const slug = grupo.bazar?.slug || grupo.bazar?.id || '';
  const urlLoja = slug && !slug.startsWith('autor-') ? `${origemPublica()}/loja/${encodeURIComponent(slug)}` : '';
  const pessoal = !!grupo.bazar?.slug?.startsWith('autor-');
  const dono = grupo.seller?.id || grupo.user?.id || grupo.userId || grupo.bazar?.ownerId || grupo.bazar?.userId || grupo.bazar?.sellerId || '';
  const irLoja = () => (dono ? setFolha('cadeia') : slug && sairPara(`/loja/${slug}`));
  const alternarSom = () => { somDesligado = !somDesligado; setMudo(somDesligado); if (video.current) video.current.muted = somDesligado; };

  // Premir e segurar (≥180 ms) pausa; um toque rápido navega.
  const premirInicio = (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; clearTimeout(premir.current); premir.current = setTimeout(() => { segurou.current = true; setSegurar(true); }, 180); };
  const premirFim = () => { clearTimeout(premir.current); if (segurou.current) { segurou.current = false; ignorar.current = true; setSegurar(false); } };
  const zona = (dir) => ({
    onPointerDown: (e) => { ignorar.current = false; premirInicio(e); }, onPointerUp: premirFim, onPointerLeave: premirFim, onPointerCancel: premirFim, onContextMenu: (e) => e.preventDefault(),
    onClick: () => { if (ignorar.current) { ignorar.current = false; return; } (dir < 0 ? anterior : seguinte)(); },
  });

  async function verVistas() {
    setVistas(null); setFolha('vistas');
    try { const d = (await request('GET', `/stories/${encodeURIComponent(h.id)}/viewers`))?.data || {}; const l = d.views || d.viewers || []; setVistas({ total: Number(d.count ?? l.length) || 0, l }); }
    catch (e) { setFolha(null); avisar(e?.message || 'Não foi possível carregar.', 'err'); }
  }
  async function eliminar() {
    setFolha('confirmar');
    if (!(await confirmar('Eliminar esta história? Esta acção não pode ser desfeita.', { perigo: true }))) return setFolha(null);
    try {
      await request('DELETE', `/stories/${encodeURIComponent(h.id)}`);
      avisar('História eliminada.', 'ok');
      setFolha(null); removido(h.id); fechar();
    } catch (e) { avisar(e?.message || 'Não foi possível eliminar.', 'err'); setFolha(null); }
  }
  async function enviar(texto, emoji) {
    if (!logado) return sairPara('/entrar');
    try { await request('POST', `/stories/${encodeURIComponent(h.id)}/reply`, { body: { text: texto } }); avisar(emoji ? 'Reação enviada.' : 'Resposta enviada.', 'ok'); if (emoji) { setEnviado(emoji); setTimeout(() => setEnviado(null), 550); } else setResp(''); }
    catch (e) { avisar(e?.message || 'Não foi possível enviar.', 'err'); }
  }

  const grupos2 = [
    [
      minha && { ico: 'eye', label: 'Ver visualizações', run: verVistas },
      minha && { ico: 'pencil', label: 'Editar história', run: () => sairPara(`/historias/${encodeURIComponent(h.id)}/editar`) },
      !minha && slug && { ico: 'store', label: pessoal ? 'Ver perfil' : 'Ir à loja', run: irLoja },
      urlLoja && { ico: 'share', label: minha ? 'Partilhar a minha loja' : 'Partilhar loja', run: () => partilharLigacao(grupo.bazar?.name || 'Loja', urlLoja) },
      !h.videoUrl && h.imageUrl && { ico: 'image', label: 'Guardar foto', run: () => guardarFoto(cld(h.imageUrl, 2000)) },
      urlLoja && { ico: 'link', label: 'Copiar ligação da loja', run: () => copiarLigacao(urlLoja) },
      h.videoUrl && { ico: mudo ? 'volumeOn' : 'volumeOff', label: mudo ? 'Ligar o som' : 'Silenciar vídeo', run: alternarSom },
    ],
    minha ? [{ ico: 'trash', label: 'Eliminar história', danger: true, run: eliminar }] : [
      { ico: 'flag', label: 'Denunciar história', danger: true, run: () => setFolha('denuncia') },
      dono && { ico: 'slash', label: pessoal ? 'Bloquear pessoa' : 'Bloquear loja', danger: true, run: () => setFolha('bloquear') },
    ],
  ];
  const botao = { background: 'none', border: 'none', color: '#fff', padding: 4 };

  return createPortal(
    <div id="story-viewer" data-no-ptr="" onTouchStart={gIni} onTouchMove={gMov} onTouchEnd={gFim} onTouchCancel={gFim} role="dialog" aria-modal="true" aria-label={`História de ${grupo.bazar?.name || 'loja'}`} className={segurar ? 'story-is-paused' : undefined}
      style={{ touchAction: 'none', position: 'fixed', inset: 0, background: '#000', zIndex: 999, display: 'flex', flexDirection: 'column', animation: 'storyViewerIn .22s cubic-bezier(.2,.8,.2,1)' }}>
      <div id="story-progress" style={{ display: 'flex', gap: 4, padding: 'calc(10px + env(safe-area-inset-top)) 10px 0' }}>
        {grupo.stories.map((s, k) => (
          <div key={s.id} style={{ flex: 1, height: 2.5, background: 'rgba(255,255,255,.35)', borderRadius: 2, overflow: 'hidden' }}>
            <div className="story-fill-bar" style={{ height: '100%', background: '#fff', width: k < pos.i ? '100%' : k === pos.i && h.videoUrl ? `${prog}%` : '0%', ...(k === pos.i && !h.videoUrl ? { animation: `story-fill ${DURACAO}ms linear forwards`, animationPlayState: pausa || !pronta ? 'paused' : 'running' } : {}) }} />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px' }}>
        <div style={{ width: 30, height: 30, borderRadius: '50%', overflow: 'hidden', cursor: 'pointer' }} onClick={irLoja}>{pessoal ? <ChatAvatar nome={grupo.bazar?.name} size={30} foto={logoDaLoja(grupo.bazar || {})} /> : <AvatarLoja nome={grupo.bazar?.name} size={30} foto={logoDaLoja(grupo.bazar || {})} />}</div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', minWidth: 0 }} onClick={irLoja}>
          <strong style={{ color: '#fff', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{grupo.bazar?.name}</strong>
          <span style={{ display: 'flex', color: 'rgba(255,255,255,.6)', flexShrink: 0 }}><Icone n="chevronRight" s={12} w={2} /></span>
        </div>
        <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 11 }}>{timeAgo(h.createdAt)}</span>
        {h.videoUrl && <button type="button" id="story-mute-btn" onClick={alternarSom} aria-label={mudo ? 'Ligar o som' : 'Silenciar'} style={{ ...botao, display: 'flex' }}><Icone n={mudo ? 'volumeOff' : 'volumeOn'} s={18} w={2} /></button>}
        <button type="button" aria-label="Mais opções" onClick={() => setFolha('menu')} className="btn-kebab btn-kebab--light"><svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true"><circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" /></svg></button>
        <button type="button" onClick={fechar} aria-label="Fechar" style={botao}><Icone n="close" s={18} w={2} /></button>
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {h.videoUrl ? <video key={h.id} id="story-video" ref={video} src={h.videoUrl} playsInline onEnded={seguinte} onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setProg((v.currentTime / v.duration) * 100); }} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            : h.imageUrl ? <img key={h.id} id="story-img" src={cld(h.imageUrl, 1080)} alt="" decoding="async" ref={(el) => { if (el?.complete && el.naturalWidth) setCarregada(h.id); }} onLoad={() => setCarregada(h.id)} onError={() => setCarregada(h.id)} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            : null}
        </div>
        <p style={{ position: 'absolute', left: 14, right: 14, bottom: 18, color: '#fff', fontSize: 14, textShadow: '0 1px 4px rgba(0,0,0,.6)', margin: 0, overflowWrap: 'anywhere' }}>{h.text}</p>
        <div {...zona(-1)} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '35%', cursor: 'pointer' }} />
        <div {...zona(1)} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '65%', cursor: 'pointer' }} />
        {h.product && (
          <div className="fc-buy-bar fc-buy-bar--story" style={{ left: 0, right: 0, bottom: h.text ? 46 : 0 }}>
            <span className="fc-buy-price">{mt(h.product.price)}</span>
            <button type="button" className="fc-buy-btn" onClick={() => sairPara(`/produto/${h.product.slug || h.product.id}`)}><Icone n={eServico(h.product.category) ? 'store' : 'cart'} s={20} w={2.4} /><span>{eServico(h.product.category) ? 'Contratar' : 'Comprar'}</span></button>
          </div>
        )}
      </div>
      <div id="story-footer" style={{ padding: '10px 14px calc(16px + env(safe-area-inset-bottom))', flexShrink: 0 }}>
        {minha ? (
          <div className="story-own-row">
            <button type="button" onClick={verVistas} style={{ background: 'rgba(255,255,255,.12)', border: 'none', color: '#fff', padding: '10px 14px', borderRadius: 'var(--pill)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}><Icone n="eye" s={15} w={2} /> Ver visualizações</button>
          </div>
        ) : (
          <>
            <div className="story-quick-react-row">
              {RAPIDAS.map(([e, k]) => <button key={e} type="button" className={`story-quick-react${enviado === e ? ' sent' : ''}`} onClick={() => enviar(e, e)} aria-label={`Reagir ${e}`} dangerouslySetInnerHTML={{ __html: selo(k, 30) }} />)}
            </div>
            <form onSubmit={(ev) => { ev.preventDefault(); if (resp.trim()) enviar(resp.trim()); }} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={resp} maxLength={500} onChange={(e) => setResp(e.target.value)} onFocus={() => setEscrever(true)} onBlur={() => setEscrever(false)} placeholder="Responder à história..." aria-label="Responder à história" style={{ flex: 1, background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.3)', borderRadius: 'var(--pill)', color: '#fff', padding: '10px 16px', fontSize: 13 }} />
              <button type="submit" aria-label="Enviar" style={{ background: 'none', border: 'none', color: '#fff', flexShrink: 0 }}><Icone n="send" s={16} w={2} /></button>
            </form>
          </>
        )}
      </div>
      {folha === 'menu' && <FolhaItens titulo={minha ? 'Gerir história' : grupo.bazar?.name || 'História'} grupos={grupos2} fechar={() => setFolha((f) => (f === 'menu' ? null : f))} Icone={Icone} />}
      {folha === 'vistas' && (
        <Camada titulo={vistas ? `${vistas.total} visualiza${vistas.total === 1 ? 'ção' : 'ções'}` : 'Visualizações'} fechar={() => setFolha(null)}>
          {!vistas ? <p className="u-caption" aria-busy="true">A carregar…</p> : !vistas.l.length ? <p style={{ color: 'var(--t4)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Ainda ninguém viu esta história.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '50vh', overflowY: 'auto' }}>
              {vistas.l.map((v, k) => { const u = v.user || v; return <div key={v.id || u.id || k} style={{ display: 'flex', alignItems: 'center', gap: 10 }}><AvatarLoja nome={u.name} size={32} foto={u.avatarUrl} /><div className="u-flex1"><div className="u-label-sm">{u.name}</div></div><span className="u-meta">{timeAgo(v.createdAt)}</span></div>; })}
            </div>
          )}
        </Camada>
      )}
      {folha === 'denuncia' && <FolhaDenuncia tipo="STORY" id={h.id} fechar={() => setFolha(null)} />}
      {folha === 'cadeia' && <Cadeia inicio={{ t: 'pessoa', id: dono, nome: grupo.bazar?.name || grupo.user?.name || 'Autor' }} fechar={() => setFolha(null)} />}
      {folha === 'bloquear' && <FolhaBloquear userId={dono} fechar={() => setFolha(null)} feito={fechar} />}
    </div>, document.body);
}

export default function Historias() {
  const [grupos, setGrupos] = useState(null);
  const [destaque, setDestaque] = useState([]);
  const [aberto, setAberto] = useState(-1);
  const { user } = useSession();
  const meuBazar = useMeuBazar();
  const router = useRouter();
  const guarda = useRef(false); // entrada no histórico: o botão "voltar" do telemóvel fecha a história

  useEffect(() => { request('GET', '/stories', { ttl: 30000 }).then((r) => setGrupos(r?.data?.groups || [])).catch(() => setGrupos([])); }, []);
  useEffect(() => { request('GET', '/bazars', { params: { limit: 12 }, ttl: 60000 }).then((r) => setDestaque(r?.data?.bazars || [])).catch(() => {}); }, []);
  useEffect(() => {
    const voltar = (e) => { if (guarda.current && !e.state?.bzHistoria) { guarda.current = false; setAberto(-1); } };
    window.addEventListener('popstate', voltar);
    return () => window.removeEventListener('popstate', voltar);
  }, []);
  const abrir = (k) => { window.history.pushState({ ...window.history.state, bzHistoria: 1 }, ''); guarda.current = true; setAberto(k); };
  const fechar = useCallback(() => { setAberto(-1); if (guarda.current) { guarda.current = false; window.history.back(); } }, []);
  // Navegar a partir da história substitui a entrada-guarda, para "voltar" regressar à página de origem.
  const sairPara = useCallback((href) => { setAberto(-1); if (guarda.current) { guarda.current = false; router.replace(href); } else router.push(href); }, [router]);
  const marcarVisto = useCallback((id) => setGrupos((l) => (l || []).map((g) => {
    if (!g.stories.some((s) => s.id === id && !s.seen)) return g;
    const stories = g.stories.map((s) => (s.id === id ? { ...s, seen: true } : s));
    return { ...g, stories, hasUnseen: stories.some((s) => !s.seen) };
  })), []);
  const removido = useCallback((id) => setGrupos((l) => (l || []).map((g) => ({ ...g, stories: g.stories.filter((s) => s.id !== id) })).filter((g) => g.stories.length)), []);

  if (!grupos) return <div className="chip-strip" style={{ display: 'flex', gap: 12, padding: 2, minHeight: 133 }}><div className="sc-skel" /><div className="sc-skel" /><div className="sc-skel" /></div>;

  const meuId = meuBazar?.id || null;
  const meu = grupos.findIndex((g) => (meuId && g.bazar?.id === meuId) || (user?.id && g.seller?.id === user.id));
  const comHistoria = new Set(grupos.map((g) => g.bazar?.id));
  const extras = destaque.filter((z) => z.id !== meuId && !comHistoria.has(z.id));
  if (!grupos.length && !extras.length && !user) return null;
  const fotoMinha = user?.avatarUrl || null;
  const verificada = (b) => !!(b?.verified || b?.seller?.verifiedSeller);

  const cartao = ({ nome, logo, capa, anel, visto, n = 0, sub = '', pessoa = false }) => (
    <>
      {capa ? <img className="sc-img" src={cld(capa, 360)} alt="" loading="lazy" decoding="async" />
        : <div className="sc-fallback" style={{ '--sc-h': matiz(nome) }}>{logo ? <img className="sc-fallback-logo" src={cld(logo, 200)} alt="" loading="lazy" decoding="async" /> : <span className="sc-fallback-ico"><Icone n="store" s={34} w={1.6} /></span>}</div>}
      <span className="sc-scrim" aria-hidden="true" />
      <span className={`sc-av sc-ring--${anel}`}><span className="sc-av-in">{pessoa ? <ChatAvatar nome={visto} size={32} foto={logo} /> : <AvatarLoja nome={visto || nome} size={32} foto={logo} />}</span></span>
      {n > 1 && <span className="sc-count">{n}</span>}
      <span className="sc-meta"><span className="sc-name">{nome}</span>{sub && <span className="sc-sub">{sub}</span>}</span>
    </>
  );
  const tocar = (fn, rotulo) => ({ role: 'button', tabIndex: 0, 'aria-label': rotulo, onClick: fn, onKeyDown: (e) => { if (e.key === 'Enter') fn(); } });

  return (
    <>
      <div className="chip-strip stories-bar" aria-label="Histórias" style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: 2 }}>
        {user && (meu > -1 ? (
          <div className={`sc-card story-tile${capaDe(grupos[meu]) ? '' : ' sc-card--plain'}`} {...tocar(() => abrir(meu), 'A sua história')}>
            {cartao({ nome: 'A sua história', pessoa: true, visto: user?.name, logo: fotoMinha, capa: capaDe(grupos[meu]), anel: grupos[meu].hasUnseen ? 'new' : 'seen', n: grupos[meu].stories.length })}
            <button type="button" className="sc-plus sc-plus--corner" aria-label="Adicionar outra história" onClick={(e) => { e.stopPropagation(); router.push('/historias/nova'); }}><Icone n="plus" s={14} w={3} /></button>
          </div>
        ) : (
          <Link className="sc-card sc-card--add story-tile" href="/historias/nova" aria-label="Criar história">
            <div className="sc-add-media">{fotoMinha ? <img className="sc-img" src={cld(fotoMinha, 360)} alt="" loading="lazy" decoding="async" /> : <div className="sc-add-initial">{(user?.name || '?').trim().charAt(0).toUpperCase()}</div>}</div>
            <span className="sc-plus" aria-hidden="true"><Icone n="plus" s={18} w={3} /></span>
            <span className="sc-add-label">Criar história</span>
          </Link>
        ))}
        {grupos.map((g, k) => (k === meu ? null : (
          <div key={g.bazar?.id || k} className={`sc-card story-tile${capaDe(g) ? '' : ' sc-card--plain'}`} {...tocar(() => abrir(k), `${g.bazar?.name || 'Loja'}${g.hasUnseen ? ' — história nova' : ''}`)}>
            {cartao({ pessoa: !!g.bazar?.slug?.startsWith('autor-'), visto: g.bazar?.name, nome: g.bazar?.name, logo: logoDaLoja(g.bazar || {}), capa: capaDe(g), anel: g.hasUnseen ? 'new' : 'seen', n: g.stories.length })}
            {verificada(g.bazar) && <i className="sc-tick" aria-label="Verificada" style={{ position: 'absolute', left: 30, top: 30 }}><Icone n="check" s={8} w={3.6} /></i>}
          </div>
        )))}
        {extras.map((z) => <Link key={z.id} className="sc-card sc-card--plain story-tile" href={`/loja/${z.slug || z.id}`} aria-label={z.name}>{cartao({ nome: z.name, logo: logoDaLoja(z), capa: null, anel: 'none', sub: 'Ver loja' })}</Link>)}
      </div>
      {aberto >= 0 && grupos[aberto] && <Visualizador grupos={grupos} inicio={aberto} meuBazarId={meuId} fechar={fechar} sairPara={sairPara} marcarVisto={marcarVisto} removido={removido} />}
    </>
  );
}
