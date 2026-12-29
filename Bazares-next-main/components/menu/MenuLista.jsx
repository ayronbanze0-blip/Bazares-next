'use client';
import { abrirMeuDia } from '@/components/FolhasDia';
import { abrirCompras } from '@/components/FolhasCompras';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import { useSession } from '@/lib/session';
import { confirmar } from '@/lib/camadas';
import { ChatAvatar } from '@/components/social/chat-ui';
import Icone from '@/components/Icone';

// Menu = menu.html do www (ronda 208c): mesmas listas, grupos, cores por ícone, pesquisa, selos, administração e confirmação de saída.
// Os destinos "@x" do vanilla (goMais) guardam bz_mais_goto e abrem /mais, como no original.
const T = {
  'my-bazar': '/meu-bazar', dashboard: '/dashboard', chat: '/conversas', 'my-orders': '/encomendas', cart: '/carrinho', favorites: '/favoritos',
  comunidades: '/comunidades', amigos: '/amigos', reels: '/reels', explorar: '/explorar', meufeed: '/meu-feed', 'my-products': '/meus-produtos',
  'kit-vendedor': '/kit-vendedor', wallet: '/carteira', premium: '/premium', ranking: '/ranking', notifications: '/notificacoes', finance: '/financas',
  mais: '/mais', settings: '/definicoes', privacy: '/privacidade', terms: '/termos', comparar: '/comparar', lista: '/lista', rascunhos: '/rascunhos',
  support: '/suporte', 'seller-guidelines': '/regras-vendedor', 'refund-policy': '/reembolsos', referrals: '/convites',
  admin: '/admin', 'admin-assistente': '/admin/assistente', 'admin-users': '/admin/utilizadores', 'admin-products': '/admin/produtos', 'admin-orders': '/admin/encomendas', 'admin-finance': '/admin/financas',
  'admin-wallet': '/admin/carteiras', 'admin-premium': '/admin/premium', 'admin-denuncias': '/admin/denuncias', 'admin-broadcast': '/admin/difusao', 'admin-reports': '/admin/relatorios',
  ecossistema: '/ecossistema', servicos: '/servicos', pro: '/pro', vagas: '/vagas', eventos: '/eventos', aprender: '/aprender', ads: '/ads', verificacao: '/verificacao',
};
const rota = (h) => { const [pg, qs] = h.replace('.html', '').split('?'); return (pg === 'pessoa' ? '/perfil' : T[pg] || '/') + (qs ? `?${qs}` : ''); };

const MN_QUICK = [['my-orders.html', 'box', 'Encomendas'], ['chat.html', 'chat', 'Mensagens'], ['cart.html', 'cart', 'Carrinho'], ['favorites.html', 'heart', 'Favoritos']];
const ALL = [
  ['my-bazar.html', 'store', 'O meu Bazar'], ['dashboard.html', 'pulse', 'Painel'], ['chat.html', 'chat', 'Mensagens'], ['my-orders.html', 'box', 'Encomendas'], ['cart.html', 'cart', 'Carrinho'], ['favorites.html', 'heart', 'Favoritos'],
  ['comunidades.html', 'users', 'Comunidades'], ['amigos.html', 'users', 'Amigos'], ['reels.html', 'play', 'Reels'], ['explorar.html', 'compass', 'Explorar'], ['meufeed.html', 'grid', 'O meu feed'], ['my-products.html', 'tag', 'Produtos'],
  ['kit-vendedor.html', 'image', 'Kit do vendedor'], ['wallet.html', 'wallet', 'Carteira'], ['premium.html', 'star', 'Premium'], ['ranking.html', 'trophy', 'Ranking'], ['notifications.html', 'bell', 'Notificações'], ['finance.html', 'bars', 'Finanças'], ['mais.html', 'clipboard', 'Mais funções'],
  ['settings.html', 'settings', 'Definições'], ['pessoa.html?edit=1', 'user', 'Editar perfil'], ['pessoa.html?edit=info', 'envelope', 'Informações da conta'], ['pessoa.html?edit=addr', 'pin', 'Endereço de levantamento'], ['privacy.html', 'lock', 'Privacidade'], ['terms.html', 'clipboard', 'Termos de utilização'],
  ['@saved', 'bookmark', 'Guardados'], ['@recent', 'clock', 'Vistos recentemente'], ['@again', 'refresh', 'Comprar de novo'], ['@deals', 'percent', 'Ofertas e promoções'], ['comparar.html', 'sliders', 'Comparar produtos'], ['lista.html', 'cart', 'Lista de compras'],
  ['@disp', 'flag', 'As minhas disputas'], ['rascunhos.html', 'type', 'Rascunhos'], ['@addr', 'pin', 'Moradas de entrega'], ['@verif', 'check', 'Verificação da conta'],
  ['support.html', 'support', 'Centro de ajuda'], ['seller-guidelines.html', 'store', 'Regras para vendedores'], ['refund-policy.html', 'rotateLeft', 'Política de reembolso'],
  ['ecossistema.html', 'grid', 'Ecossistema'], ['servicos.html', 'store', 'Sokofy Services'], ['pro.html', 'sparkle', 'Sokofy Pro'], ['vagas.html', 'users', 'Sokofy Jobs'], ['eventos.html', 'clock', 'Sokofy Events'], ['aprender.html', 'clipboard', 'Soko Learn'], ['ads.html', 'megaphone', 'Sokofy Ads'], ['verificacao.html', 'check', 'Pedir verificação'],
];
const ADMIN = [['admin-assistente.html', 'sparkle', 'Assistente do admin'], ['admin.html', 'pulse', 'Visão geral'], ['admin-users.html', 'user', 'Utilizadores'], ['admin-products.html', 'box', 'Produtos'], ['admin-orders.html', 'cart', 'Encomendas'], ['admin-finance.html', 'bars', 'Financeiro'], ['admin-wallet.html', 'wallet', 'Carteiras'], ['admin-premium.html', 'star', 'Códigos Premium'], ['admin-denuncias.html', 'flag', 'Denúncias'], ['admin-broadcast.html', 'megaphone', 'Alertas'], ['admin-reports.html', 'clipboard', 'Relatórios']];
const COL = { store: 'o', pulse: 'v', chat: 'b', box: 'o', cart: 'g', heart: 'r', users: 'v', play: 'r', compass: 't', grid: 'b', tag: 'o', image: 'v', wallet: 'g', star: 'o', trophy: 'o', bell: 'o', bars: 'g', clipboard: 's', user: 'b', settings: 's', envelope: 't', pin: 'r', lock: 's', bookmark: 'v', clock: 's', refresh: 't', percent: 'r', sliders: 's', flag: 'o', type: 's', check: 'g', support: 't', rotateLeft: 'o', megaphone: 'o' };
const COL_H = { 'amigos.html': 'b', 'comunidades.html': 'v', 'referrals.html': 'r', 'terms.html': 's', 'seller-guidelines.html': 'o', 'finance.html': 'g', 'dashboard.html': 'v', 'my-products.html': 'o', 'lista.html': 'g', '@disp': 'o', '@verif': 'g', 'mais.html': 's' };
const cor = (h, i) => COL_H[h] || COL[i] || 'b';
const norm = (v) => (v || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function grupos(admin) {
  const pick = (hs) => hs.map((h) => ALL.find((x) => x[0] === h)).filter(Boolean);
  const g = [
    ['Vender', pick(['my-products.html', 'dashboard.html', 'finance.html'])],
    ['Serviços Sokofy', pick(['ecossistema.html', 'servicos.html', 'vagas.html', 'ads.html', 'eventos.html', 'aprender.html', 'pro.html', 'verificacao.html'])],
    ['Compras', pick(['@again', 'lista.html', 'comparar.html', '@recent', '@saved', '@deals', '@disp', '@addr'])],
    ['Comunidade', pick(['explorar.html', 'reels.html', 'comunidades.html', 'amigos.html', 'meufeed.html', 'rascunhos.html', 'ranking.html'])],
    ['Carteira e conta', pick(['wallet.html', 'premium.html', 'notifications.html', '@verif', 'mais.html']).concat([['referrals.html', 'heart', 'Convidar amigos']])],
    ['Definições', pick(['settings.html', 'pessoa.html?edit=1', 'pessoa.html?edit=info', 'pessoa.html?edit=addr', 'privacy.html'])],
    ['Ajuda', pick(['support.html', 'seller-guidelines.html', 'refund-policy.html', 'terms.html'])],
  ];
  if (admin) g.splice(6, 0, ['Administração', ADMIN]);
  return g;
}

export default function MenuLista() {
  const { user, sair } = useSession();
  const router = useRouter();
  const [q, setQ] = useState(''), [nChat, setNChat] = useState(0), [nNotif, setNNotif] = useState(0);
  useEffect(() => {
    let vivo = true;
    request('GET', '/chat/unread-count').then((r) => vivo && setNChat(Number(r?.data?.count) || 0)).catch(() => {});
    request('GET', '/notifications', { params: { unreadOnly: 'true', limit: 50 } }).then((r) => { const d = r?.data || {}; const l = Array.isArray(d.notifications) ? d.notifications : []; vivo && setNNotif(Number(d.unreadCount != null ? d.unreadCount : (d.meta?.total ?? d.pagination?.total ?? d.total ?? l.length)) || 0); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  if (!user) return null;
  const nb = (h) => { const n = h === 'chat.html' ? nChat : h === 'notifications.html' ? nNotif : 0; return n > 0 ? (n > 9 ? '9+' : String(n)) : ''; };
  const ir = (h) => { if (h[0] === '@') { try { sessionStorage.setItem('bz_mais_goto', h.slice(1)); } catch {} router.push('/mais'); } else router.push(rota(h)); };
  const busca = norm(q);
  const gs = grupos(user.role === 'ADMIN').map(([t, rows]) => [t, rows.filter(([, , l]) => !busca || norm(l).includes(busca))]);
  const total = gs.reduce((n, [, r]) => n + r.length, 0);
  const foto = user.avatarUrl || user.photoUrl || null;
  async function terminar() {
    if (await confirmar('Vai precisar de entrar outra vez para ver as suas encomendas e mensagens.', { titulo: 'Terminar sessão?', confirmar: 'Terminar', perigo: true })) { await sair(); router.replace('/'); }
  }
  return (
    <div className="pg-mn">
      <div className="mn" id="mn">
        <div className="mn-me-row">
          <button className="mn-card mn-me" onClick={() => router.push('/perfil')}>
            {foto ? <img src={cld(foto, 96)} alt="" className="avatar" loading="lazy" decoding="async" style={{ width: 48, height: 48, objectFit: 'cover' }} /> : <ChatAvatar nome={user.name} size={48} />}
            <span style={{ minWidth: 0 }}><b>{user.name || ''}</b><small>Ver o seu perfil</small></span>
            <span className="mn-go"><Icone n="chevronRight" s={18} w={2.2} /></span>
          </button>
          <button className="mn-gear" onClick={() => router.push('/definicoes')} aria-label="Definições" title="Definições"><Icone n="settings" s={22} w={1.9} /><em>Definições</em></button>
        </div>
        <label className="mn-find">
          <span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></span>
          <input type="search" placeholder="Procurar no menu" aria-label="Procurar no menu" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {!busca && <button className="mn-card mn-shop mn-top" onClick={abrirMeuDia}><span className="mn-ico"><Icone n="pulse" s={19} w={2} /></span><span><b>O meu dia</b><small>Saldo, encomendas e ferramentas</small></span></button>}
        {!busca && <button className="mn-card mn-shop mn-top" onClick={abrirCompras}><span className="mn-ico"><Icone n="box" s={19} w={2} /></span><span><b>As minhas compras</b><small>Gastos, lojas e comprar de novo</small></span></button>}
        {!busca && <div className="mn-quick mn-top">{MN_QUICK.map(([hr, ic, l]) => <button key={hr} className="mn-q" onClick={() => ir(hr)}><span className="mn-ico" data-c={cor(hr, ic)}><Icone n={ic} s={19} w={2} /></span>{l}{nb(hr) ? <em>{nb(hr)}</em> : null}</button>)}</div>}
        {!busca && <button className="mn-card mn-shop mn-top" onClick={() => router.push('/meu-bazar')}><span className="mn-ico"><Icone n="store" s={19} w={2} /></span><span><b>O meu Bazar</b><small>Produtos, encomendas e link da loja</small></span><span className="mn-go"><Icone n="chevronRight" s={18} w={2.2} /></span></button>}
        {gs.map(([t, rows]) => (
          <section className="mn-grp" key={t} hidden={!rows.length}>
            <div className="mn-sec">{t}</div>
            <div className="mn-grplist">
              {rows.map(([hr, ic, l]) => (
                <button key={hr + l} className={`mn-row${hr === 'premium.html' ? ' gold' : ''}`} data-k={l.toLowerCase()} onClick={() => ir(hr)}>
                  <span className="mn-ico" data-c={cor(hr, ic)}><Icone n={ic} s={17} w={2} /></span><span>{l}</span>{nb(hr) ? <span className="mn-nb">{nb(hr)}</span> : null}<span className="mn-go"><Icone n="chevronRight" s={16} w={2.2} /></span>
                </button>
              ))}
            </div>
          </section>
        ))}
        <div className="mn-empty" id="mn-none" hidden={total > 0}><b>Nada encontrado</b>Tente outra palavra, por exemplo &quot;carteira&quot;.</div>
        <button className="mn-out" onClick={terminar}><Icone n="logout" s={18} w={2} />Terminar sessão</button>
      </div>
    </div>
  );
}
