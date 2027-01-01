'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { useCarrinho } from '@/lib/carrinho';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import { guardarRecente, lerRecentes, tirarRecente, limparRecentes } from '@/lib/pesquisas-recentes';
import Icone from './Icone';
import { abrirMenuPagina } from '@/lib/menu-pagina';
import Cabecalho from '@/components/mk/Cabecalho';
import { lerTitulo, ouvirTitulo } from '@/lib/titulo-topo';
import { rotaMk } from '@/lib/mk-rotas';

// Cabeçalho idêntico ao buildTopbar() do vanilla (js/app.js): mesmo HTML, mesmas classes tb-*, estilos em legacy.css.
// Ordem (sessão iniciada): menu/voltar · símbolo + nome · lupa (centro) · lua · sino · mensagens · carrinho · ⋮ · perfil.
const RAIZ = [/^\/$/, /^\/feed$/, /^\/explorar/, /^\/conversas(\/)?$/, /^\/admin/];
const TITULOS = [
  [/^\/historias\/nova/, 'Criar História'], [/^\/historias\/.+\/editar/, 'Editar História'],
  [/^\/servicos\/novo/, 'Novo serviço'], [/^\/menu/, 'Menu'], [/^\/carrinho/, 'Carrinho'], [/^\/checkout/, 'Finalizar compra'], [/^\/encomendas\/.+/, 'Encomendas'], [/^\/novo-produto/, 'Adicionar Produto'], [/^\/encomendas/, 'Encomendas'],
  [/^\/favoritos/, 'Favoritos'], [/^\/amigos/, 'Amigos'], [/^\/carteira/, 'Carteira'], [/^\/definicoes/, 'Definições'], [/^\/notificacoes/, 'Notificações'],
  [/^\/pesquisa/, 'Pesquisar'], [/^\/produtos/, 'Produtos'], [/^\/lojas/, 'Lojas'], [/^\/loja\//, 'Loja'], [/^\/produto\//, 'Produto'], [/^\/categorias/, 'Categorias'],
  [/^\/comunidades/, 'Grupos'], [/^\/premium/, 'Premium'], [/^\/suporte/, 'Suporte'], [/^\/convites/, 'Convidar amigos'], [/^\/ranking/, 'Ranking'],
  [/^\/dashboard/, 'Painel'], [/^\/meu-bazar/, 'A minha loja'], [/^\/meus-produtos/, 'Meus produtos'], [/^\/financas/, 'Finanças da loja'],
  [/^\/anuncios\/novo/, 'Novo post'], [/^\/reels\/novo/, 'Novo reel'], [/^\/reels\/.+\/editar/, 'Editar reel'], [/^\/anuncios/, 'Os meus posts'], [/^\/rascunhos/, 'Rascunhos'], [/^\/meu-feed/, 'O meu feed'], [/^\/pessoa\//, 'Perfil'], [/^\/perfil/, 'Perfil'],
  [/^\/vagas/, 'Soko Jobs'], [/^\/ads/, 'Sokofy Ads'], [/^\/eventos/, 'Soko Events'], [/^\/aprender/, 'Soko Learn'], [/^\/pro$/, 'Sokofy Pro'], [/^\/verificacao/, 'Verificação'], [/^\/business/, 'Business'], [/^\/ecossistema\/precos/, 'Preços'],
  [/^\/servicos$/, 'Soko Services'], [/^\/promote/, 'Sokofy Promote'], [/^\/soko-verification/, 'Verification'],
];
const SEM_TOPBAR = [/^\/entrar/, /^\/registar/, /^\/recuperar/, /^\/verificar-email/, /^\/reels\/?$/];

const badge = (n) => (n > 99 ? '99+' : String(n));

function Avatar({ nome, foto, size }) {
  if (foto) return <img src={cld(foto, size * 2)} alt="" className="avatar" loading="lazy" decoding="async" style={{ width: size, height: size, objectFit: 'cover' }} />;
  const ini = ((nome || '?').replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
  return <span className="avatar" style={{ width: size, height: size, display: 'inline-grid', placeItems: 'center', fontSize: size * 0.4, fontWeight: 700, color: '#fff', background: '#0069B0', borderRadius: '50%' }}>{ini}</span>;
}

// Símbolo da marca (brandMark do vanilla): toldo capulana sobre fachada, em quadrado arredondado azul.
function Simbolo({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 76 76" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block', flexShrink: 0 }} aria-hidden="true">
      <defs>
        <linearGradient id="bzMarkGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: 'var(--b-400)' }} /><stop offset="1" style={{ stopColor: 'var(--b-600)' }} /></linearGradient>
      </defs>
      <rect width="76" height="76" rx="19" fill="url(#bzMarkGrad)" />
      <path d="M12 30 15 18Q15.8 14.5 19.5 14.5H56.5Q60.2 14.5 61 18L64 30Z" fill="#fff" />
      <path d="M19 17h7.6l-1.6 13h-9.5z" fill="#F59E0B" /><path d="M34.2 17h7.6l1.5 13h-9z" fill="#00922F" /><path d="M49.4 17H57l3.5 13h-9z" fill="#F59E0B" />
      <path d="M12 30h52v3.4a2.6 2.6 0 0 1-2.6 2.6H14.6A2.6 2.6 0 0 1 12 33.4z" fill="#fff" />
      <path d="M19 36v20a3 3 0 0 0 3 3h32a3 3 0 0 0 3-3V36" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 59V47a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Nome da página no www, para as regras [data-page="…"] do style.css (ex.: esconder sino e carrinho em formulários).
const PAGINA_WWW = [[/^\/checkout/, 'checkout.html'], [/^\/novo-produto/, 'novoproduto.html'], [/^\/comunidades\/nova/, 'nova-comunidade.html'], [/^\/anuncios\/novo/, 'anuncio.html']];

export default function Topbar() {
  const { logado, pronto, user } = useSession();
  const { qtd } = useCarrinho();
  const caminho = usePathname() || '/';
  const router = useRouter();
  const ref = useRef(null);
  const [procura, setProcura] = useState(false);
  const [q, setQ] = useState('');
  const [recentes, setRecentes] = useState([]);
  const [notif, setNotif] = useState(0);
  const [msgs, setMsgs] = useState(0);

  const visitante = pronto && !logado;
  const landing = caminho === '/' && visitante;
  const editorHistoria = /^\/historias\//.test(caminho); // historia.html: só voltar, título e ⋮
  const raiz = RAIZ.some((r) => r.test(caminho)) || (/^\/perfil/.test(caminho));
  const perfilCab = logado && (/^\/(perfil|pessoa\/|loja\/)/.test(caminho));
  const sub = logado && (!raiz || perfilCab) && !landing && !/^\/admin/.test(caminho);
  const nomePagina = useSyncExternalStore(ouvirTitulo, lerTitulo, () => '');
  const titulo = nomePagina ? nomePagina : /^\/perfil/.test(caminho) ? (user?.name || 'Perfil') : (TITULOS.find(([r]) => r.test(caminho)) || [])[1] || 'Sokofy';

  // Contadores: sino e mensagens (mesmos endpoints do vanilla / BottomNav), a cada minuto e ao voltar ao separador.
  useEffect(() => {
    if (!logado) { setNotif(0); setMsgs(0); return undefined; }
    let vivo = true;
    const ler = () => {
      if (document.hidden) return;
      request('GET', '/notifications', { params: { unreadOnly: 'true', limit: 50 } }).then((r) => {
        const d = r?.data || {}; const lista = Array.isArray(d.notifications) ? d.notifications : [];
        const n = d.unreadCount != null ? Number(d.unreadCount) : Number(d.meta?.total ?? d.pagination?.total ?? d.total ?? lista.length);
        vivo && setNotif(n || 0);
      }).catch(() => {});
      request('GET', '/chat/unread-count').then((r) => vivo && setMsgs(Number(r?.data?.count) || 0)).catch(() => {});
    };
    ler();
    const t = setInterval(ler, 60000);
    document.addEventListener('visibilitychange', ler);
    return () => { vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', ler); };
  }, [logado, caminho]);

  useEffect(() => { setProcura(false); setQ(''); }, [caminho]);

  // Classes no <body> que o style.css do vanilla usa para o cabeçalho (sub-páginas, visitante, landing).
  useEffect(() => {
    const b = document.body;
    b.classList.toggle('pg-landing', landing);
    b.classList.toggle('has-subbar', !!sub);
    b.classList.toggle('bz-guest', visitante);
    b.classList.add('ui-v2');
    return () => { b.classList.remove('pg-landing', 'has-subbar', 'bz-guest'); };
  }, [landing, sub, visitante]);

  // O nome Sokofy cede à lua/lupa (fitTopbarName do vanilla): mede o espaço real em vez de breakpoints.
  const ajustarNome = useCallback(() => {
    const tb = ref.current; if (!tb) return;
    tb.style.removeProperty('--tb-name-w'); tb.classList.remove('tb-noname');
    const nm = tb.querySelector('.tb-logo-name .bz-wm'); const s = tb.querySelector('#tb-search-wrap');
    if (!nm || !s || procura || sub) return;
    if (getComputedStyle(s).position !== 'absolute') return;
    const lua = tb.querySelector('.tb-darkmode'); const mr = lua && lua.getBoundingClientRect();
    const parar = mr && mr.width > 0 ? mr.left : s.getBoundingClientRect().left;
    const sobra = Math.floor(parar - nm.getBoundingClientRect().left - 8);
    if (sobra < 44) tb.classList.add('tb-noname'); else tb.style.setProperty('--tb-name-w', Math.min(84, sobra) + 'px');
  }, [procura, sub]);
  useLayoutEffect(() => {
    ajustarNome();
    const f = () => requestAnimationFrame(ajustarNome);
    window.addEventListener('resize', f, { passive: true });
    try { document.fonts && document.fonts.ready.then(f); } catch {}
    return () => window.removeEventListener('resize', f);
  }, [ajustarNome, logado, pronto, caminho]);

  // fitTopbarTitle do vanilla: se o título não cabe, o carrinho (que também está no ⋮) cede o lugar.
  useLayoutEffect(() => {
    const medir = () => {
      const tb = ref.current; if (!tb) return;
      tb.classList.remove('tb-tight');
      const t = tb.querySelector('#tb-title');
      if (t && tb.classList.contains('tb-sub') && !tb.classList.contains('tb-center') && t.clientWidth > 0 && t.scrollWidth > t.clientWidth + 1) tb.classList.add('tb-tight');
    };
    medir();
    const f = () => requestAnimationFrame(medir);
    window.addEventListener('resize', f, { passive: true });
    try { document.fonts && document.fonts.ready.then(f); } catch {}
    return () => window.removeEventListener('resize', f);
  }, [caminho, titulo, logado, pronto]);

  function alternarTema() {
    const h = document.documentElement; const novo = h.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    h.setAttribute('data-theme', novo);
    try { localStorage.setItem('bz_theme', novo); } catch {}
  }
  function pesquisar(termo) {
    const t = (termo || '').trim(); if (!t) return;
    guardarRecente(t); setProcura(false); router.push(`/pesquisa?q=${encodeURIComponent(t)}`);
  }
  function abrirProcura() { setProcura(true); setRecentes(lerRecentes()); }

  if (SEM_TOPBAR.some((r) => r.test(caminho)) || !pronto) return <header id="topbar" className="tb-vazio" aria-hidden="true" style={{ minHeight: 56 }} />;

  const mk = logado && rotaMk(caminho);
  if (mk) return <Cabecalho titulo={mk[1]} caminho={caminho} notif={notif} carrinho={qtd} />;

  const classe = ['', sub ? 'tb-sub' : '', perfilCab ? 'tb-center' : '', procura ? 'tb-search-active' : ''].filter(Boolean).join(' ');
  return (
    <header id="topbar" ref={ref} className={classe.trim() || undefined} data-page={PAGINA_WWW.find(([r]) => r.test(caminho))?.[1] || caminho}>
      {raiz && (!perfilCab || caminho === '/perfil')
        ? <Link href="/menu" className="tb-btn tb-menu-btn" aria-label="Menu"><Icone n="menu" s={20} w={2} /></Link>
        : <button type="button" className="tb-btn tb-menu-btn" onClick={() => (history.length > 1 ? router.back() : router.push('/'))} aria-label="Voltar"><Icone n="arrowLeft" s={20} w={2.2} /></button>}
      <Link href="/" className="tb-logo" aria-label="Sokofy">
        <Simbolo size={38} />
        <div className="tb-logo-text">
          <span className="tb-logo-name"><span className="bz-wm bz-wm--tb">
            <img className="bz-wm-d" src="/icons/brand/sokofy-wordmark-dark.png" alt="Sokofy" width="84" height="34" decoding="async" />
            <img className="bz-wm-l" src="/icons/brand/sokofy-wordmark.png" alt="" aria-hidden="true" width="84" height="34" decoding="async" />
          </span></span>
          <span className="tb-logo-tagline">Compra · Vende · Conecta</span>
        </div>
      </Link>
      {sub && <h1 className="tb-title" id="tb-title">{titulo}</h1>}
      {landing ? (
        <>
          <div className="tb-spacer" />
          <Link href="/pesquisa" className="tb-btn" aria-label="Pesquisar" title="Pesquisar"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg></Link>
        </>
      ) : (
        <div className="tb-search" id="tb-search-wrap">
          <button type="button" className="tb-search-back" id="tb-search-back" onClick={() => setProcura(false)} aria-label="Fechar pesquisa"><Icone n="chevronLeft" s={19} w={2.2} /></button>
          <span className="si"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg></span>
          <input id="gsearch" value={q} placeholder={procura ? 'Pesquisar produtos, lojas e pessoas...' : ''} aria-label="Pesquisar" autoComplete="off"
            onChange={(e) => setQ(e.target.value)} onFocus={abrirProcura} onBlur={() => setTimeout(() => setProcura(false), 150)}
            onKeyDown={(e) => { if (e.key === 'Enter') pesquisar(q); }} />
          {procura && !q.trim() && recentes.length > 0 && (
            <div id="search-dd" style={{ display: 'block' }}>
              <div style={{ padding: '7px 12px 3px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--t4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Pesquisas recentes</span>
                <button type="button" onMouseDown={(e) => { e.preventDefault(); limparRecentes(); setRecentes([]); }} style={{ background: 'none', border: 'none', color: 'var(--t4)', fontSize: 11, fontWeight: 600, cursor: 'pointer', textTransform: 'none' }}>Limpar</button>
              </div>
              {recentes.map((t) => (
                <div key={t} className="sdd-item" style={{ justifyContent: 'space-between' }} onMouseDown={(e) => { e.preventDefault(); pesquisar(t); }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 13 }}><Icone n="clock" s={14} />{t}</span>
                  <button type="button" aria-label="Remover" onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); tirarRecente(t); setRecentes(lerRecentes()); }} style={{ background: 'none', border: 'none', color: 'var(--t4)', cursor: 'pointer', padding: 4 }}><Icone n="close" s={12} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="tb-actions">
        {sub && <Link href="/pesquisa" className="tb-btn tb-sub-search" aria-label="Pesquisar" title="Pesquisar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg></Link>}
        {logado && !editorHistoria && <Link href="/notificacoes" className="tb-btn" id="notif-btn" title="Notificações" aria-label="Notificações"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>{notif > 0 && <span className="tb-badge" id="notif-count">{badge(notif)}</span>}</Link>}
        {logado && <Link href="/conversas" className="tb-btn tb-opt" title="Mensagens" aria-label="Mensagens"><Icone n="chat" s={19} />{msgs > 0 && <span className="tb-badge" id="tb-chat-count">{badge(msgs)}</span>}</Link>}
        {logado && !editorHistoria && <Link href="/carrinho" className="tb-btn tb-cart-btn" title="Carrinho" aria-label={qtd ? `Carrinho, ${qtd} ${qtd === 1 ? 'item' : 'itens'}` : 'Carrinho'} style={{ position: 'relative' }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
          {qtd > 0 && <span className="tb-badge tb-cart-badge" id="tb-cart-count">{badge(qtd)}</span>}</Link>}
        <button type="button" className="tb-btn tb-darkmode" onClick={alternarTema} title="Modo escuro" aria-label="Alternar modo escuro"><Icone n="moon" s={18} /></button>
        {!landing && /^\/.+/.test(caminho) && caminho !== '/feed' && <button type="button" className="tb-btn tb-more" onClick={abrirMenuPagina} title="Mais opções" aria-label="Mais opções"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><circle cx="12" cy="5" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="12" cy="19" r="1.9" /></svg></button>}
        {logado
          ? <><span className="tb-div" aria-hidden="true" /><Link href="/perfil" className="tb-btn tb-profile-btn" title="Perfil" aria-label="Perfil"><Avatar nome={user?.name} foto={user?.avatarUrl} size={28} /><span className="online-dot" /></Link></>
          : <>
              <Link href="/entrar" className="btn btn-ghost btn-sm" style={landing ? { color: '#fff', borderColor: 'rgba(255,255,255,.3)' } : undefined}>Entrar</Link>
              <Link href="/registar" className="btn btn-terra btn-sm">Criar conta</Link>
            </>}
      </div>
    </header>
  );
}
