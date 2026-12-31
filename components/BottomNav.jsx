'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/lib/session';
import { request } from '@/lib/api';
import Icone from './Icone';
import { useFeatures, rotaVisivel } from '@/lib/app-config';
import Camada from '@/components/ui/Camada';
import BarraBaixo from '@/components/mk/BarraBaixo';
import { rotaMk, semBarraMk } from '@/lib/mk-rotas';

// Barra inferior do vanilla (mountBottomNav): Início · Explorar · Publicar · Amigos · Mensagens · Menu. Só com sessão; o style.css esconde-a em ecrãs largos.
// No vanilla só estas páginas montam a barra inferior: home, reels, explorar, pessoa (perfil) e dashboard.
const MOSTRAR = [/^\/$/, /^\/feed$/, /^\/reels$/, /^\/explorar$/, /^\/perfil$/, /^\/pessoa\/[^/]+$/, /^\/dashboard$/, /^\/amigos$/, /^\/menu$/];

// Folha do "+" (openCreateSheet do vanilla). O Business vem primeiro; o resto vai em dois grupos. Tudo o que se cria já é rota do Next.
const BUSINESS = { href: '/business', ico: 'bars', t: 'Sokofy Business', d: 'Anunciar, destacar e gerir o seu negócio' };
const PUBLICAR = [
  { href: '/novo-produto', ico: 'box', t: 'Produto', d: 'Vender um artigo' },
  { href: '/anuncios/novo', ico: 'megaphone', t: 'Anúncio', d: 'Novidade ou promoção' },
  { href: '/historias/nova', ico: 'camera', t: 'História', d: 'Visível por 24 horas' },
  { href: '/reels/novo', ico: 'video', t: 'Reel', d: 'Vídeo curto vertical' },
];
const NEGOCIO = [
  { href: '/servicos/novo', ico: 'tools', t: 'Serviço', d: 'Ofereça o seu trabalho' },
  { href: '/vagas?aba=publicar', ico: 'briefcase', t: 'Vaga', d: 'Recrute para o seu negócio' },
  { href: '/eventos?aba=meus', ico: 'calendar', t: 'Evento', d: 'Organize e venda bilhetes' },
];

// Páginas estáticas de public/ (.html) precisam de <a>; as rotas do Next usam <Link> (sem recarregar).
function Opcao({ c, classe, seta }) {
  const corpo = (<>
    <span className="cr-ico"><Icone n={c.ico} s={20} /></span>
    <span className="cr-txt"><b>{c.t}</b><small>{c.d}</small></span>
    {seta && <Icone n="chevronRight" s={18} className="cr-seta" />}
  </>);
  return c.href.endsWith('.html') ? <a href={c.href} className={classe}>{corpo}</a> : <Link href={c.href} className={classe}>{corpo}</Link>;
}

function FolhaCriar({ feat, fechar }) {
  const ver = (c) => rotaVisivel(feat, c.href);
  const publicar = PUBLICAR.filter(ver);
  const negocio = NEGOCIO.filter(ver);
  return (
    <Camada variante="sheet" titulo="Criar" fechar={fechar}>
      <div className="cr">
        {ver(BUSINESS) && <Opcao c={BUSINESS} classe="cr-biz" seta />}
        {publicar.length > 0 && (
          <section>
            <h3>Publicar</h3>
            <div className="cr-grelha">{publicar.map((c) => <Opcao key={c.href} c={c} classe="cr-bloco" />)}</div>
          </section>
        )}
        {negocio.length > 0 && (
          <section>
            <h3>Serviços, vagas e eventos</h3>
            <div className="cr-lista">{negocio.map((c) => <Opcao key={c.href} c={c} classe="cr-linha" seta />)}</div>
          </section>
        )}
      </div>
    </Camada>
  );
}

export default function BottomNav() {
  const { pronto, logado } = useSession();
  const caminho = usePathname() || '/';
  const [naoLidas, setNaoLidas] = useState(0);
  const [folha, setFolha] = useState(false);
  const feat = useFeatures();
  const mk = pronto && logado && !!rotaMk(caminho) && !semBarraMk(caminho);
  const visivel = pronto && logado && !rotaMk(caminho) && MOSTRAR.some((r) => r.test(caminho));

  useEffect(() => {
    document.body.classList.toggle('has-bottom-nav', visivel || mk);
    return () => document.body.classList.remove('has-bottom-nav');
  }, [visivel, mk]);
  useEffect(() => { setFolha(false); }, [caminho]);

  useEffect(() => {
    if (!visivel) return;
    let vivo = true;
    const ler = () => { if (document.hidden) return; request('GET', '/chat/unread-count').then((r) => vivo && setNaoLidas(Number(r?.data?.count) || 0)).catch(() => {}); };
    ler();
    const t = setInterval(ler, 60000);
    document.addEventListener('visibilitychange', ler);
    return () => { vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', ler); };
  }, [visivel]);

  if (mk) return <BarraBaixo caminho={caminho} />;
  if (!visivel) return null;
  const ativo = (k) => (k === 'home' ? caminho === '/' || caminho === '/reels' || caminho === '/feed' : k === 'explorar' ? caminho.startsWith('/explorar') : k === 'chat' ? caminho.startsWith('/conversas') : k === 'amigos' ? caminho.startsWith('/amigos') : caminho.startsWith('/menu') || caminho.startsWith('/perfil'));
  const Item = ({ k, href, ico, rotulo, badge }) => (
    <Link href={href} className={`bn-item${ativo(k) ? ' active' : ''}`} aria-current={ativo(k) ? 'page' : undefined}>
      {badge ? <span className="badge-dot">{badge > 99 ? '99+' : badge}</span> : null}
      <Icone n={ico} s={21} w={ativo(k) ? 2.2 : 1.9} /><span>{rotulo}</span>
    </Link>
  );
  return (
    <>
      <nav className="bottom-nav" aria-label="Navegação principal">
        <Item k="home" href="/" ico="home" rotulo="Início" />
        <Item k="explorar" href="/explorar" ico="compass" rotulo="Explorar" />
        <button type="button" className="bn-item bn-item-main" onClick={() => setFolha(true)} aria-label="Publicar" aria-haspopup="dialog">
          <div className="bn-item-main-ico"><Icone n="plus" s={22} w={2.8} /></div><span>Publicar</span>
        </button>
        <Item k="amigos" href="/amigos" ico="users" rotulo="Amigos" />
        <Item k="chat" href="/conversas" ico="chat" rotulo="Mensagens" badge={naoLidas} />
        <Item k="menu" href="/menu" ico="bars" rotulo="Menu" />
      </nav>
      {folha && <FolhaCriar feat={feat} fechar={() => setFolha(false)} />}
    </>
  );
}
