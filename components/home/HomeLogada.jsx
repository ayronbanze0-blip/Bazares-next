'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import '../../app/home-logada.css';
import FeedParaTi from '@/components/social/FeedParaTi';
import { Tendencias, ProdutosParaSi, Comunidades, BannerVantagens } from './SeccoesHome';
import Icone from '@/components/Icone';
import { ChatAvatar } from '@/components/social/chat-ui';
import Historias from '@/components/social/Historias';
import ErrorBoundary from '@/components/ErrorBoundary';
import OQueFazer from '@/components/mente/OQueFazer';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import Ecossistema from '@/components/ecossistema/Ecossistema';
import { estiloDe, ofertaDe } from '@/lib/estilos';
import { useMeuBazar } from '@/lib/meu-bazar';

const CHAVE_OCULTO = 'sokofy:saldo-oculto';
const nome1 = (n) => String(n || '').trim().split(/\s+/)[0] || '';

function Carteira() {
  const [saldo, setSaldo] = useState(undefined);
  const [oculto, setOculto] = useState(false);
  useEffect(() => { try { setOculto(localStorage.getItem(CHAVE_OCULTO) === '1'); } catch {} }, []);
  useEffect(() => {
    let vivo = true;
    request('GET', '/wallet/summary').then((r) => { const d = r?.data || {}; vivo && setSaldo(d.balance ?? d.available ?? d.wallet?.balance ?? 0); }).catch(() => vivo && setSaldo(null));
    return () => { vivo = false; };
  }, []);
  const alternar = (e) => { e.preventDefault(); e.stopPropagation(); setOculto((o) => { const n = !o; try { localStorage.setItem(CHAVE_OCULTO, n ? '1' : '0'); } catch {} return n; }); };
  const valor = saldo === undefined ? '…' : saldo === null ? '—' : oculto ? '••••' : Number(saldo).toLocaleString('pt-MZ', { useGrouping: 'always', maximumFractionDigits: 2 });
  return (
    <section className="hp-top">
      <Link href="/carteira" className="hp-wallet press" style={{ textDecoration: 'none', color: 'inherit' }} aria-label="Abrir carteira">
        <div className="hp-wallet-main">
          <span className="hp-wallet-label"><Icone n="wallet" s={14} w={2.2} />Saldo da carteira</span>
          <div className="hh-wallet-amt hp-wallet-amt"><span>{valor}</span> <small>MT</small></div>
        </div>
        <button type="button" className="hp-eye" onClick={alternar} aria-label={oculto ? 'Mostrar saldo' : 'Ocultar saldo'}><Icone n={oculto ? 'eyeOff' : 'eye'} s={18} /></button>
        <span className="hp-wallet-add"><Icone n="plus" s={14} w={2.6} /><span>Carregar</span></span>
        <span className="hp-secure"><Icone n="shield" s={13} w={2.2} /><span>Seguro e confiável</span></span>
      </Link>
    </section>
  );
}

const Q = ({ c, href, ico, t, s }) => <Link href={href} className={`q ${c} press`}><s><Icone n={ico} s={18} w={2.2} /></s><b>{t}</b><span>{s}</span><em className="q-go"><Icone n="chevronRight" s={12} w={2.8} /></em><i className="q-wm" aria-hidden="true"><Icone n={ico} s={78} w={1.4} /></i></Link>;

// Home com sessão = home.html do www (ronda 208c): carteira, histórias, compositor (todos; muda com o tipo de Bazar), atalhos + banner "Vantagens",
// Tendências, "O que fazer agora", Produtos para si, Grupos, separadores do feed e feed. CSS em app/home-logada.css (prefixo .pg-home).
export default function HomeLogada({ user }) {
  const router = useRouter();
  const [aba, setAba] = useState('foryou');
  const loja = useMeuBazar();
  const vende = !!loja;
  const pergunta = !loja ? 'Em que está a pensar' : estiloDe(loja)?.pergunta || 'O que está a vender hoje';
  const nome = nome1(user?.name);
  const foto = user?.avatarUrl;
  // Vindo do separador "Seguindo" do Explorar (?tab=following).
  useEffect(() => { try { if (new URLSearchParams(window.location.search).get('tab') === 'following') setAba('following'); } catch {} }, []);
  // Um só cabeçalho no feed (bzFeedSolo) + botão "Voltar ao topo" (_setupToTop do home.html).
  const [subir, setSubir] = useState(false);
  useEffect(() => {
    const raiz = document.documentElement;
    let raf = 0;
    const ver = () => {
      raf = 0;
      const marca = document.getElementById('feed-tabs-anchor');
      const barra = document.getElementById('topbar')?.offsetHeight || 64;
      const y = window.scrollY;
      raiz.classList.toggle('bz-feed-solo', !!marca && y > 4 && marca.getBoundingClientRect().top <= barra);
      setSubir(y > 900);
    };
    const aoDeslizar = () => { if (!raf) raf = requestAnimationFrame(ver); };
    window.addEventListener('scroll', aoDeslizar, { passive: true });
    ver();
    return () => { window.removeEventListener('scroll', aoDeslizar); cancelAnimationFrame(raf); raiz.classList.remove('bz-feed-solo'); };
  }, []);
  const avatar = (n) => <ChatAvatar nome={user?.name || nome || '?'} size={n} foto={foto} />;
  return (
    <div className="pg-home">
      <button type="button" id="bz-totop" className={subir ? 'show' : ''} aria-label="Voltar ao topo" tabIndex={subir ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg></button>
      <div id="view" className="pg-body">
        <div className="home-wrap">
          <Carteira />

          <div className="home-section home-section--cozy"><ErrorBoundary nome="historias" compacto><Historias /></ErrorBoundary></div>

          <div className="home-section" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {loja !== undefined && (
              <div className="hp-compose">
                <Link href="/anuncios/novo" className="hp-compose-input" style={{ textDecoration: 'none' }}>{avatar(36)}<span>{pergunta}{nome ? `, ${nome}` : ''}?</span></Link>
                <div className="hp-compose-acts">
                  <Link href="/anuncios/novo" className="hp-act hp-act--foto"><Icone n="camera" s={18} /><span>Foto</span></Link>
                  <Link href="/reels/novo" className="hp-act hp-act--reel"><Icone n="video" s={18} /><span>Reel</span></Link>
                  {vende ? <>
                    {ofertaDe(loja) === 'servicos' ? <Link href="/servicos/novo" className="hp-act hp-act--prod"><Icone n="tools" s={18} /><span>Serviço</span></Link> : <Link href="/novo-produto" className="hp-act hp-act--prod"><Icone n="box" s={18} /><span>Produto</span></Link>}
                  </> : <Link href="/meu-bazar" className="hp-act hp-act--prod"><Icone n="store" s={18} /><span>Criar Bazar</span></Link>}
                </div>
              </div>
            )}
            <Ecossistema compacto />
            <div className="qg qg4">
              <Q c="q1" href="/reels" ico="video" t="Reels" s="Vídeos" /><Q c="q2" href="/premium" ico="megaphone" t="Vantagens" s="Ofertas" />
              <Q c="q3" href="/explorar" ico="star" t="Descobrir" s="Novidades" /><Q c="q5" href="/lojas" ico="store" t="Lojas" s="Seguir" />
            </div>
            <div className="qg qg2">
              <Q c="q4" href="/mais" ico="grid" t="Mais" s="Outras opções" />
              <BannerVantagens vende={vende} />
            </div>
          </div>

          <Tendencias />
          <div className="home-section home-section--cozy"><ErrorBoundary nome="hoje" compacto><OQueFazer /></ErrorBoundary></div>
          <ProdutosParaSi />
          <Comunidades />

          <div id="feed-tabs-anchor" style={{ height: 0, margin: 0, padding: 0 }} aria-hidden="true" />
          <div className="feed-tabs-bar">
            <div className="card" style={{ padding: '4px 16px' }}>
              <div className="chip-strip" style={{ display: 'flex', gap: 22, overflowX: 'auto', WebkitMaskImage: 'linear-gradient(to right,#000 calc(100% - 22px),transparent 100%)', maskImage: 'linear-gradient(to right,#000 calc(100% - 22px),transparent 100%)' }}>
                {[['foryou', 'Para si'], ['following', 'Seguindo'], ['friends', 'Amigos']].map(([k, t]) => <button key={k} className={`feed-tab-btn${aba === k ? ' active' : ''}`} id={`tab-${k}`} onClick={() => setAba(k)}>{t}</button>)}
                <button className="feed-tab-btn" id="tab-stores" onClick={() => router.push('/lojas')}>Lojas</button>
                <button className="feed-tab-btn" id="tab-reels" onClick={() => router.push('/reels')} style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Icone n="video" s={13} />Reels</button>
              </div>
            </div>
          </div>

          <div className="home-section home-social" style={{ marginBottom: 0 }}>
            <ErrorBoundary nome="feed"><FeedParaTi aba={aba} semAbas /></ErrorBoundary>
          </div>
        </div>
      </div>
    </div>
  );
}
