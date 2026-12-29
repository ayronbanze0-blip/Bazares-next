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

// Barra inferior do vanilla (mountBottomNav): Início · Explorar · Criar · Chat · Perfil. Só com sessão; o style.css esconde-a em ecrãs largos.
// No vanilla só estas páginas montam a barra inferior: home, reels, explorar, pessoa (perfil) e dashboard.
const MOSTRAR = [/^\/$/, /^\/feed$/, /^\/reels$/, /^\/explorar$/, /^\/perfil$/, /^\/pessoa\/[^/]+$/, /^\/dashboard$/];

// Folha do "+" (openCreateSheet do vanilla). Tudo o que se cria já é rota do Next.
const CRIAR = [
  { href: '/novo-produto', ico: 'box', t: 'Produto', d: 'Um artigo à venda na loja' },
  { href: '/anuncios/novo', ico: 'megaphone', t: 'Anúncio', d: 'Uma novidade ou promoção' },
  { href: '/historias/nova', ico: 'clock', t: 'História', d: 'Uma foto que desaparece em 24 horas' },
  { href: '/reels/novo', ico: 'video', t: 'Reel', d: 'Um vídeo curto na vertical' },
  { href: '/servicos/novo', ico: 'store', t: 'Serviço', d: 'Ofereça o seu trabalho' },
  { href: '/vagas?aba=publicar', ico: 'users', t: 'Vaga', d: 'Recrute para o seu negócio' },
  { href: '/eventos?aba=meus', ico: 'clock', t: 'Evento', d: 'Organize e venda bilhetes' },
  { href: '/business', ico: 'sparkle', t: 'Crescer no Sokofy', d: 'Ads, Promote, Pro e Verification' },
];

// Páginas estáticas de public/ (.html) precisam de <a>; as rotas do Next usam <Link> (sem recarregar).
function Opcao({ c }) {
  const corpo = (<>
    <span className="nx-av" style={{ borderRadius: 12 }}><Icone n={c.ico} s={20} /></span>
    <span style={{ minWidth: 0 }}><b style={{ display: 'block' }}>{c.t}</b><small style={{ opacity: .7 }}>{c.d}</small></span>
  </>);
  const est = { textDecoration: 'none', color: 'inherit', justifyContent: 'flex-start', flexWrap: 'nowrap', gap: 12 };
  return c.href.endsWith('.html') ? <a href={c.href} className="nx-lin" style={est}>{corpo}</a> : <Link href={c.href} className="nx-lin" style={est}>{corpo}</Link>;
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
  const ativo = (k) => (k === 'home' ? caminho === '/' || caminho === '/reels' || caminho === '/feed' : k === 'explorar' ? caminho.startsWith('/explorar') : k === 'chat' ? caminho.startsWith('/conversas') : caminho.startsWith('/perfil') || caminho.startsWith('/pessoa'));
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
        <button type="button" className="bn-item bn-item-main" onClick={() => setFolha(true)} aria-label="Criar" aria-haspopup="dialog">
          <div className="bn-item-main-ico"><Icone n="plus" s={22} w={2.8} /></div><span>Criar</span>
        </button>
        <Item k="chat" href="/conversas" ico="chat" rotulo="Chat" badge={naoLidas} />
        <Item k="perfil" href="/perfil" ico="user" rotulo="Perfil" />
      </nav>
      {folha && (
        <Camada variante="sheet" titulo="O que quer criar?" fechar={() => setFolha(false)}>
          <div>
            {CRIAR.filter((c) => rotaVisivel(feat, c.href)).map((c) => (
              <Opcao key={c.href} c={c} />
            ))}
            <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 10 }} onClick={() => setFolha(false)}>Cancelar</button>
          </div>
        </Camada>
      )}
    </>
  );
}
