import Gestos from '@/components/Gestos';
import AvisoPremium from '@/components/AvisoPremium';
import Actualizavel from '@/components/Actualizavel';
import './styles/base/01-fundamentos.css';
import './styles/base/02-navegacao-hero.css';
import './styles/base/03-cartoes-listas.css';
import './styles/base/04-carteira-folhas-publicar.css';
import './styles/base/05-comercio-movimento.css';
import './styles/base/06-premium-social-reels.css';
import './styles/base/07-editores-formularios.css';
import './styles/base/08-componentes-v2.css';
import './styles/base/09-tipografia-compacto.css';
import './styles/base/10-carteira.css';
import './styles/base/11-responsivo-polimento.css';
import './styles/base/12-acabamento.css';
import './styles/base/13-feed-facebook.css';
import './styles/base/14-media-identidade.css';
import './styles/base/15-textos-gestos.css';
import './styles/vanilla/js-injectado.css';
import './home-identity.css';
import './hero-landing.css';
// Ordem do vanilla: style.css, home-identity.css e só depois o <style> de cada página.
import './styles/vanilla/pages/amigos.css';
import './styles/vanilla/pages/anuncios__id__editar.css';
import './styles/vanilla/pages/anuncios__novo.css';
import './styles/vanilla/pages/carteira.css';
import './styles/vanilla/pages/categorias.css';
import './styles/vanilla/pages/comparar.css';
import './styles/vanilla/pages/comunidades.css';
import './styles/vanilla/pages/conversas.css';
import './styles/vanilla/pages/conversas__com__userId.css';
import './styles/vanilla/pages/conversas__id.css';
import './styles/vanilla/pages/dashboard.css';
import './styles/vanilla/pages/encomendas.css';
import './styles/vanilla/pages/encomendas__id.css';
import './styles/vanilla/pages/entrar.css';
import './styles/vanilla/pages/explorar.css';
import './styles/vanilla/pages/historias__id__editar.css';
import './styles/vanilla/pages/historias__nova.css';
import './styles/vanilla/pages/home.css';
import './styles/vanilla/pages/lista.css';
import './styles/vanilla/pages/loja__slug.css';
import './styles/vanilla/pages/menu.css';
import './styles/vanilla/pages/meu_bazar.css';
import './styles/vanilla/pages/meus_produtos.css';
import './styles/vanilla/pages/meus_produtos__id__editar.css';
import './styles/vanilla/pages/notificacoes.css';
import './styles/vanilla/pages/novo_produto.css';
import './styles/vanilla/pages/perfil.css';
import './styles/vanilla/pages/pesquisa.css';
import './styles/vanilla/pages/pessoa__id.css';
import './styles/vanilla/pages/premium.css';
import './styles/vanilla/pages/privacidade.css';
import './styles/vanilla/pages/produtos.css';
import './styles/vanilla/pages/rascunhos.css';
import './styles/vanilla/pages/reels__id__editar.css';
import './styles/vanilla/pages/reels__novo.css';
import './styles/vanilla/pages/reembolsos.css';
import './styles/vanilla/pages/registar.css';
import './styles/vanilla/pages/regras_vendedor.css';
import './styles/vanilla/pages/termos.css';
import './splash.css';
import './home-page.css';
import './next.css';
import './styles/vanilla/next-extra.css';
import './tokens.css';
import './criacao.css';
import './home.css';
import './meu-bazar.css';
import './meus-produtos.css';
import './escrow.css';
import './desempenho.css';
import './adaptavel.css';
import './servicos.css';
import './mockup.css';
import './refino.css';
import './folhas.css';
import './criar.css';
import './ajustes.css';
import './acabamento.css';
import './percurso.css';
import './utilitarios.css';
import SemNativos from '@/components/ui/SemNativos';
import RotaCss from '@/components/RotaCss';
import { ROTAS_CSS } from '@/lib/rota-css';
import Topbar from '@/components/Topbar';
import MenuPagina from '@/components/MenuPagina';
import Sons from '@/components/Sons';
import { SessionProvider } from '@/lib/session';
import { CarrinhoProvider } from '@/lib/carrinho';
import PwaPush from '@/components/PwaPush';
import ErrorBoundary from '@/components/ErrorBoundary';
import PwaStatus from '@/components/PwaStatus';
import ComparadorBarra from '@/components/marketplace/Comparador';
import SistemaInit from '@/components/SistemaInit';
import OfflineInit from '@/components/OfflineInit';
import AppInit from '@/components/AppInit';
import Avisos from '@/components/Avisos';
import Dialogos from '@/components/ui/Dialogos';
import BodyGuard from '@/components/ui/BodyGuard';
import BottomNav from '@/components/BottomNav';
import FolhasProduto from '@/components/FolhasProduto';
import FolhasFerramentas from '@/components/FolhasFerramentas';
import FolhasContexto from '@/components/FolhasContexto';
import FolhasPost from '@/components/FolhasPost';
import FolhasDia from '@/components/FolhasDia';
import FolhasCompras from '@/components/FolhasCompras';
import Marketing from '@/components/Marketing';

// As mesmas fontes (mesmo URL) do vanilla: o CSS copiado pede 'Sora' e 'Inter' pelo nome.
const FONTES = 'https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Instrument+Sans:ital,wght@1,500&family=Inter:ital,opsz,wght@0,14..32,400;0,14..32,500;0,14..32,600;0,14..32,700;1,14..32,500&display=swap';

// Corre antes de pintar: se há sessão guardada, a landing fica escondida até a sessão ser confirmada (ver home.css).
// Marca a rota em <html data-pg> antes da primeira pintura (ver lib/rota-css.js).
const MARCA_ROTA = `try{var r=${JSON.stringify(ROTAS_CSS)},c=location.pathname;for(var i=0;i<r.length;i++)if(new RegExp(r[i][0]).test(c)){document.documentElement.setAttribute('data-pg',r[i][1]);break}}catch(e){}`;
const ANTES_DE_PINTAR = MARCA_ROTA + "try{if(localStorage.getItem('bazares_rt'))document.documentElement.dataset.sessao='1'}catch(e){}"
  + "try{var h=document.documentElement;if(localStorage.getItem('bz_premium_hint')==='1')h.setAttribute('data-premium','true')}catch(e){}"
  + "try{var rec=function(){if(Date.now()-(+sessionStorage.getItem('bz_rec')||0)<60000)return;sessionStorage.setItem('bz_rec',Date.now());var f=function(){location.reload()};window.caches?caches.keys().then(function(k){return Promise.all(k.map(function(n){return caches.delete(n)}))}).then(f,f):f()};addEventListener('error',function(e){var s=e.target&&e.target.src||'';if(s.indexOf('/_next/static/')>-1||/ChunkLoadError|Loading chunk/.test(e.message||''))rec()},true);addEventListener('unhandledrejection',function(e){if(/ChunkLoadError|Loading chunk/.test(String(e.reason)))rec()})}catch(e){}"
  + "try{document.documentElement.setAttribute('data-accent',localStorage.getItem('bz_accent')||'ocean')}catch(e){}"
  + "try{var t=localStorage.getItem('bz_theme');if(t)document.documentElement.setAttribute('data-theme',t);else if(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.setAttribute('data-theme','dark')}catch(e){}";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://bazares.pages.dev';

export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Sokofy — O marketplace moçambicano', template: '%s — Sokofy' },
  description: 'Compra e vende em Moçambique com lojas verificadas e pagamento seguro.',
  manifest: '/manifest.json',
  icons: { icon: [{ url: '/icons/favicon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', sizes: '192x192' }], apple: '/icons/apple-touch-icon-180.png' },
  openGraph: { siteName: 'Sokofy', locale: 'pt_MZ', type: 'website', images: ['/icons/og-image.png'] },
  appleWebApp: { capable: true, title: 'Sokofy', statusBarStyle: 'black-translucent' },
};
export const viewport = { themeColor: '#00A3F5', viewportFit: 'cover', width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="pt" data-theme="light" data-accent="ocean" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTES} />
        <script dangerouslySetInnerHTML={{ __html: ANTES_DE_PINTAR }} />
      </head>
      <body><SessionProvider><CarrinhoProvider><SistemaInit /><Marketing /><OfflineInit /><AppInit /><PwaPush /><PwaStatus /><Avisos /><Dialogos /><BodyGuard /><RotaCss /><Topbar /><MenuPagina /><Sons /><main id="main"><ErrorBoundary nome="pagina"><Actualizavel>{children}</Actualizavel></ErrorBoundary></main><ComparadorBarra /><BottomNav /><FolhasDia /><FolhasCompras /><FolhasProduto /><FolhasPost /><FolhasContexto /><FolhasFerramentas /><Gestos /><AvisoPremium /></CarrinhoProvider></SessionProvider><SemNativos /></body>
    </html>
  );
}
