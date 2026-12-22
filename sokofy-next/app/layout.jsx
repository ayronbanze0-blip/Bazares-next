import { Sora, Inter, Instrument_Sans } from 'next/font/google';
import './styles/vanilla/shared.css'; // Design system Vanilla partilhado; regras exclusivas ficam em styles/vanilla/pages/*.css
import './styles/vanilla/next-extra.css';
import './home-identity.css';
import './splash.css';
import './next.css';
import './tokens.css';
import './criacao.css';
import './home.css';
import './escrow.css';
import './desempenho.css';
import Topbar from '@/components/Topbar';
import RotaCss from '@/components/RotaCss';
import { ROTAS_CSS } from '@/lib/rota-css';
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

// Fontes servidas pelo próprio Next (self-host, sem salto de layout). As variáveis são lidas em app/home.css.
const sora = Sora({ subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700', '800'], display: 'swap', variable: '--font-sora' });
const inter = Inter({ subsets: ['latin', 'latin-ext'], axes: ['opsz'], display: 'swap', variable: '--font-inter' });
const alt = Instrument_Sans({ subsets: ['latin'], weight: ['500'], style: ['italic'], display: 'swap', variable: '--font-alt' }); // só o preço riscado (--f-alt)

// Corre antes de pintar: se há sessão guardada, a landing fica escondida até a sessão ser confirmada (ver home.css).
// Marca a rota em <html data-pg> antes da primeira pintura (ver lib/rota-css.js).
const MARCA_ROTA = `try{var r=${JSON.stringify(ROTAS_CSS)},c=location.pathname;for(var i=0;i<r.length;i++)if(new RegExp(r[i][0]).test(c)){document.documentElement.setAttribute('data-pg',r[i][1]);break}}catch(e){}`;
const ANTES_DE_PINTAR = MARCA_ROTA + "try{if(localStorage.getItem('bazares_rt'))document.documentElement.dataset.sessao='1'}catch(e){}"
  + "try{var h=document.documentElement;if(localStorage.getItem('bz_premium_hint')==='1')h.setAttribute('data-premium','true')}catch(e){}"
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
    <html lang="pt" data-theme="light" data-accent="ocean" className={`${sora.variable} ${inter.variable} ${alt.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTES_DE_PINTAR }} />
      </head>
      <body><SessionProvider><CarrinhoProvider><RotaCss /><SistemaInit /><OfflineInit /><AppInit /><PwaPush /><PwaStatus /><Avisos /><Dialogos /><BodyGuard /><Topbar /><main id="main"><ErrorBoundary nome="pagina">{children}</ErrorBoundary></main><ComparadorBarra /><BottomNav /></CarrinhoProvider></SessionProvider></body>
    </html>
  );
}
