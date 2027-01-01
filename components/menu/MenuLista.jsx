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

// Menu por categorias, em grelha de cartões: pesquisa, selos, administração e confirmação de saída.
// Os destinos "@x" do vanilla (goMais) guardam bz_mais_goto e abrem /mais, como no original.
const T = {
  'my-bazar': '/meu-bazar', dashboard: '/dashboard', chat: '/conversas', 'my-orders': '/encomendas', cart: '/carrinho', favorites: '/favoritos',
  comunidades: '/comunidades', amigos: '/amigos', reels: '/reels', explorar: '/explorar', meufeed: '/meu-feed', 'my-products': '/meus-produtos',
  'kit-vendedor': '/kit-vendedor', wallet: '/carteira', premium: '/premium', ranking: '/ranking', notifications: '/notificacoes', finance: '/financas',
  mais: '/mais', settings: '/definicoes', privacy: '/privacidade', terms: '/termos', comparar: '/comparar', lista: '/lista', rascunhos: '/rascunhos',
  support: '/suporte', 'seller-guidelines': '/regras-vendedor', 'refund-policy': '/reembolsos', referrals: '/convites',
  admin: '/admin', 'admin-assistente': '/admin/assistente', 'admin-users': '/admin/utilizadores', 'admin-products': '/admin/produtos', 'admin-orders': '/admin/encomendas', 'admin-finance': '/admin/financas',
  'admin-wallet': '/admin/carteiras', 'admin-premium': '/admin/premium', 'admin-denuncias': '/admin/denuncias', 'admin-broadcast': '/admin/difusao', 'admin-reports': '/admin/relatorios',
  business: '/business', ecossistema: '/ecossistema', servicos: '/servicos', pro: '/pro', vagas: '/vagas', eventos: '/eventos', aprender: '/aprender', ads: '/ads', verificacao: '/verificacao',
};
const rota = (h) => { const [pg, qs] = h.replace('.html', '').split('?'); return (pg === 'pessoa' ? '/perfil' : T[pg] || '/') + (qs ? `?${qs}` : ''); };

// [destino, ícone, nome]. "!x" abre uma folha; "@x" abre /mais nessa secção. As categorias aparecem por esta ordem, em grelha.
const CATEGORIAS = [
  ['Sokofy Business', 'business', 'briefcase', [['business.html', 'bars', 'Centro Business'], ['my-bazar.html', 'store', 'O meu Bazar'], ['my-products.html', 'tag', 'Produtos'], ['dashboard.html', 'pulse', 'Painel'], ['finance.html', 'wallet', 'Finanças'], ['ads.html', 'megaphone', 'Sokofy Ads'], ['kit-vendedor.html', 'image', 'Kit do vendedor'], ['rascunhos.html', 'type', 'Rascunhos']]],
  ['Marketplace', 'mercado', 'store', [['explorar.html', 'compass', 'Explorar'], ['my-orders.html', 'box', 'Encomendas'], ['cart.html', 'cart', 'Carrinho'], ['favorites.html', 'heart', 'Favoritos'], ['!compras', 'box', 'As minhas compras'], ['@again', 'refresh', 'Comprar de novo'], ['@deals', 'percent', 'Ofertas e promoções'], ['lista.html', 'cart', 'Lista de compras'], ['comparar.html', 'sliders', 'Comparar produtos'], ['ranking.html', 'trophy', 'Ranking'], ['@saved', 'bookmark', 'Guardados'], ['@recent', 'clock', 'Vistos recentemente'], ['@addr', 'pin', 'Moradas de entrega'], ['@disp', 'flag', 'As minhas disputas']]],
  ['Social', 'social', 'users', [['chat.html', 'chat', 'Mensagens'], ['amigos.html', 'users', 'Amigos'], ['comunidades.html', 'users', 'Grupos'], ['reels.html', 'play', 'Reels'], ['meufeed.html', 'grid', 'O meu feed'], ['notifications.html', 'bell', 'Notificações']]],
  ['Serviços', 'servicos', 'grid', [['servicos.html', 'store', 'Sokofy Services'], ['vagas.html', 'users', 'Sokofy Jobs'], ['eventos.html', 'clock', 'Sokofy Events'], ['aprender.html', 'clipboard', 'Soko Learn'], ['ecossistema.html', 'grid', 'Ecossistema']]],
  ['Carteira e conta', 'conta', 'wallet', [['!dia', 'pulse', 'O meu dia'], ['wallet.html', 'wallet', 'Carteira'], ['premium.html', 'star', 'Premium'], ['pro.html', 'sparkle', 'Sokofy Pro'], ['@verif', 'check', 'Verificação da conta'], ['verificacao.html', 'check', 'Pedir verificação'], ['mais.html', 'clipboard', 'Mais funções']]],
];
// Grupos fechados no fim da página, para não alongar a lista.
const FECHADOS = [
  ['Definições e privacidade', 'settings', [['settings.html', 'settings', 'Definições'], ['pessoa.html?edit=1', 'user', 'Editar perfil'], ['pessoa.html?edit=info', 'envelope', 'Informações da conta'], ['pessoa.html?edit=addr', 'pin', 'Endereço de levantamento'], ['privacy.html', 'lock', 'Privacidade']]],
  ['Ajuda e suporte', 'support', [['support.html', 'support', 'Centro de ajuda'], ['seller-guidelines.html', 'store', 'Regras para vendedores'], ['refund-policy.html', 'rotateLeft', 'Política de reembolso'], ['terms.html', 'clipboard', 'Termos de utilização']]],
];
const ADMIN = [['admin-assistente.html', 'sparkle', 'Assistente do admin'], ['admin.html', 'pulse', 'Visão geral'], ['admin-users.html', 'user', 'Utilizadores'], ['admin-products.html', 'box', 'Produtos'], ['admin-orders.html', 'cart', 'Encomendas'], ['admin-finance.html', 'bars', 'Financeiro'], ['admin-wallet.html', 'wallet', 'Carteiras'], ['admin-premium.html', 'star', 'Códigos Premium'], ['admin-denuncias.html', 'flag', 'Denúncias'], ['admin-broadcast.html', 'megaphone', 'Alertas'], ['admin-reports.html', 'clipboard', 'Relatórios']];
const norm = (v) => (v || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function MenuLista() {
  const { user, sair } = useSession();
  const router = useRouter();
  const [q, setQ] = useState(''), [aberto, setAberto] = useState(''), [nChat, setNChat] = useState(0), [nNotif, setNNotif] = useState(0);
  useEffect(() => {
    let vivo = true;
    request('GET', '/chat/unread-count').then((r) => vivo && setNChat(Number(r?.data?.count) || 0)).catch(() => {});
    request('GET', '/notifications', { params: { unreadOnly: 'true', limit: 50 } }).then((r) => { const d = r?.data || {}; const l = Array.isArray(d.notifications) ? d.notifications : []; vivo && setNNotif(Number(d.unreadCount != null ? d.unreadCount : (d.meta?.total ?? d.pagination?.total ?? d.total ?? l.length)) || 0); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  if (!user) return null;
  const nb = (h) => { const n = h === 'chat.html' ? nChat : h === 'notifications.html' ? nNotif : 0; return n > 0 ? (n > 9 ? '9+' : String(n)) : ''; };
  const ir = (h) => { if (h === '!dia') abrirMeuDia(); else if (h === '!compras') abrirCompras(); else if (h[0] === '@') { try { sessionStorage.setItem('bz_mais_goto', h.slice(1)); } catch {} router.push('/mais'); } else router.push(rota(h)); };
  const busca = norm(q);
  const filtrar = (rows) => rows.filter(([, , l]) => !busca || norm(l).includes(busca));
  const cats = CATEGORIAS.map(([t, id, ic, rows]) => [t, id, ic, filtrar(rows)]).filter(([, , , r]) => r.length);
  const saltar = (id) => document.getElementById(`mn-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const fechados = FECHADOS.concat(user.role === 'ADMIN' ? [['Administração', 'lock', ADMIN]] : []).map(([t, ic, rows]) => [t, ic, filtrar(rows)]).filter(([, , r]) => r.length);
  const total = cats.length + fechados.length;
  const linha = ([hr, ic, l]) => (
    <button key={hr} className="mn-row" onClick={() => ir(hr)}>
      <span className="mn-ico"><Icone n={ic} s={17} w={2} /></span><span>{l}</span><span className="mn-go"><Icone n="chevronRight" s={16} w={2.2} /></span>
    </button>
  );
  const foto = user.avatarUrl || user.photoUrl || null;
  async function terminar() {
    if (await confirmar('Vai precisar de entrar outra vez para ver as suas encomendas e mensagens.', { titulo: 'Terminar sessão?', confirmar: 'Terminar', perigo: true })) { await sair(); router.replace('/'); }
  }
  return (
    <div className="pg-mn">
      <div className="mn" id="mn">
        <div className="mn-me-row">
          <button className="mn-card mn-me" onClick={() => router.push('/perfil')}>
            {foto ? <img src={cld(foto, 96)} alt="" className="avatar" loading="lazy" decoding="async" style={{ width: 40, height: 40, objectFit: 'cover' }} /> : <ChatAvatar nome={user.name} size={40} />}
            <span style={{ minWidth: 0 }}><b>{user.name || ''}</b><small>Ver o seu perfil</small></span>
            <span className="mn-go"><Icone n="chevronRight" s={18} w={2.2} /></span>
          </button>
          <button className="mn-gear" onClick={() => router.push('/definicoes')} aria-label="Definições" title="Definições"><Icone n="settings" s={22} w={1.9} /><em>Definições</em></button>
        </div>
        <label className="mn-find">
          <span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></span>
          <input type="search" placeholder="Procurar no menu" aria-label="Procurar no menu" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {!busca && (
          <nav className="mn-chips" aria-label="Categorias">
            {cats.map(([t, id, ic]) => <button key={id} type="button" onClick={() => saltar(id)}><Icone n={ic} s={15} w={2} />{t.replace('Sokofy ', '').replace(' e conta', '')}</button>)}
          </nav>
        )}
        {cats.map(([t, id, ic, rows]) => (
          <section key={id} id={`mn-${id}`} className="mn-cat" aria-label={t}>
            <h2 className="mn-sec"><i><Icone n={ic} s={15} w={2.2} /></i>{t}</h2>
            <div className="mn-grid">
              {rows.map(([hr, ico, l]) => (
                <button key={hr} className={`mn-tile${hr === 'business.html' ? ' mn-destaque' : ''}`} onClick={() => ir(hr)}>
                  <span className="mn-ico"><Icone n={ico} s={16} w={2} /></span>
                  <span className="mn-nome">{l}{hr === 'business.html' && <small>Anunciar, destacar e gerir o seu negócio</small>}</span>
                  {nb(hr) ? <em>{nb(hr)}</em> : null}
                </button>
              ))}
            </div>
          </section>
        ))}
        {!busca && (
          <button className="mn-card mn-invite" onClick={() => router.push('/convites')}>
            <span className="mn-ico"><Icone n="heart" s={20} w={2} /></span>
            <span><b>Convidar amigos</b><small>Traga os seus amigos para a Sokofy</small></span>
            <span className="mn-go"><Icone n="chevronRight" s={18} w={2.2} /></span>
          </button>
        )}
        {fechados.length > 0 && (
          <div className="mn-folds">
            {fechados.map(([t, ic, rows]) => {
              const ver = !!busca || aberto === t;
              return (
                <div key={t} className="mn-fold">
                  <button className="mn-fold-t" aria-expanded={ver} onClick={() => setAberto(ver ? '' : t)}>
                    <Icone n={ic} s={22} w={1.9} /><span>{t}</span><span className="mn-go"><Icone n="chevronRight" s={18} w={2.2} /></span>
                  </button>
                  {ver && <div className="mn-grplist">{rows.map(linha)}</div>}
                </div>
              );
            })}
          </div>
        )}
        <div className="mn-empty" id="mn-none" hidden={total > 0}><b>Nada encontrado</b>Tente outra palavra, por exemplo &quot;carteira&quot;.</div>
        <button className="mn-out" onClick={terminar}><Icone n="logout" s={18} w={2} />Terminar sessão</button>
        <div className="mn-marca">
          <span className="bz-wm">
            <img className="bz-wm-d" src="/icons/brand/sokofy-wordmark-dark.png" alt="Sokofy" width="84" height="34" />
            <img className="bz-wm-l" src="/icons/brand/sokofy-wordmark.png" alt="" aria-hidden="true" width="84" height="34" />
          </span>
          <small>Compra · Vende · Conecta</small>
        </div>
      </div>
    </div>
  );
}
