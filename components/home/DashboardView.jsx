'use client';
import { Entrada } from '@/components/descoberta/Cadeia';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { mt, cld } from '@/lib/format';
import Onboarding from '@/components/auth/Onboarding';
import Icone from '@/components/Icone';
import ProductCard from '@/components/ProductCard';
import EstadoBadge from '@/components/comercio/EstadoBadge';

// Porte de www/dashboard.html (DOM .dx-*). CSS em app/dashboard/vanilla.css.
const get = (p, params) => request('GET', p, { params }).then((r) => r?.data || {});
const tenta = (p, params) => get(p, params).catch(() => ({}));
const CURSO = ['PENDENTE', 'ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA'];
const n = (l, st) => l.filter((o) => st.includes(o.status)).length;

async function carregar() {
  let bazar = null;
  // 404 = ainda não tem Bazar; qualquer outra falha é erro (não é "sem loja").
  try { bazar = (await get('/bazars/me')).bazar || null; } catch (e) { if (e?.status !== 404) throw e; }
  const [u, stats] = await Promise.all([tenta('/chat/unread-count'), tenta('/users/me/stats')]);
  const base = { bazar, unread: u.count || 0, stats };
  if (bazar) {
    const [rec, fin] = await Promise.all([tenta('/orders/received', { limit: 100 }), tenta('/finance/me', { limit: 1 })]);
    return { ...base, orders: rec.orders || [], saldo: fin.walletBalance || 0 };
  }
  const [mine, feat] = await Promise.all([tenta('/orders/mine', { limit: 4 }), tenta('/products/featured')]);
  let products = feat.products || [];
  if (!products.length) products = (await tenta('/products', { limit: 12, sort: 'new' })).products || [];
  return { ...base, orders: mine.orders || [], products, saldo: stats.walletBalance || 0 };
}

const Chev = () => <span className="dx-chev"><Icone n="chevronRight" s={18} w={2} /></span>;
const Cabeca = ({ t, href, ver }) => <div className="dx-h"><h2>{t}</h2>{href && <Link className="dx-link" href={href}>{ver}</Link>}</div>;
const Nota = ({ href, ic, t, sub, cls = '' }) => <Link className={`dx-note ${cls}`} href={href}><span className="dx-note-i"><Icone n={ic} s={18} /></span><span className="dx-note-t"><b>{t}</b><span>{sub}</span></span><Chev /></Link>;
const Acoes = ({ l }) => <div className="dx-acts">{l.map(([t, ic, href, o = {}]) => <Link key={t} className={`dx-act ${o.main ? 'main' : ''}`} href={href}>{o.badge > 0 && <span className="dx-badge">{o.badge > 99 ? '99+' : o.badge}</span>}<span className="dx-act-i"><Icone n={ic} s={21} w={o.main ? 2.2 : 2} /></span>{t}</Link>)}</div>;
const Chips = ({ l }) => <div className="dx-chips" role="group" aria-label="Atalhos">{l.map(([t, ic, href]) => <Link key={t} className="dx-chip" href={href}><Icone n={ic} s={16} w={2} />{t}</Link>)}</div>;
const Stat = ({ href, ic, l, v, small }) => <Link className="dx-stat" href={href}><small>{ic && <Icone n={ic} s={16} />}{l}</small><b style={small ? { fontSize: 'var(--fs-md)' } : undefined}>{v}</b></Link>;

function Carteira({ saldo, pills }) {
  const [hide, setHide] = useState(false);
  useEffect(() => { try { setHide(localStorage.getItem('bz_wl_hide') === '1'); } catch {} }, []);
  const troca = () => { setHide(!hide); try { localStorage.setItem('bz_wl_hide', hide ? '0' : '1'); } catch {} };
  return (
    <section className="dx-card" aria-label="Carteira">
      <div className="dx-top"><span className="dx-label">Saldo da carteira</span><button type="button" className="dx-eye" onClick={troca} aria-pressed={hide} aria-label="Mostrar ou esconder saldo"><Icone n={hide ? 'eyeOff' : 'eye'} s={20} /></button></div>
      <div className="dx-bal"><span className="dx-bal-n">{hide ? '••••' : mt(saldo).replace(/\u00A0MT$/, '')}</span><span className="dx-cur">MT</span></div>
      <div className="dx-pills">{pills.map(([t, ic, href], i) => <Link key={t} className={`dx-pill ${i ? '' : 'main'}`} href={href}><Icone n={ic} s={17} w={2} /> {t}</Link>)}</div>
    </section>
  );
}

function Semana({ orders }) {
  const dias = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return { d, v: 0 }; });
  orders.forEach((o) => { const x = new Date(o.createdAt); x.setHours(0, 0, 0, 0); const dia = dias.find((a) => a.d.getTime() === x.getTime()); if (dia) dia.v += Number(o.total) || 0; });
  const max = Math.max(1, ...dias.map((a) => a.v)), total = dias.reduce((a, b) => a + b.v, 0);
  return (
    <div className="dx-panel"><div className="dx-wk-sum"><span>Últimos 7 dias</span><b>{mt(total)}</b></div>
      <div className="dx-week" role="img" aria-label={`Vendas por dia nos últimos 7 dias, total ${mt(total)}`}>{dias.map((a, i) => <div key={i} className={`dx-wd ${a.v ? '' : 'zero'} ${i === 6 ? 'today' : ''}`} title={mt(a.v)}><i style={{ height: `${Math.max(3, Math.round((a.v / max) * 100))}%` }} /><span>{'DSTQQSS'[a.d.getDay()]}</span></div>)}</div>
    </div>
  );
}

function Comprador({ d }) {
  const s = d.stats;
  const img = (o) => o.items?.[0]?.image || o.items?.[0]?.imageUrl || o.items?.[0]?.product?.images?.[0];
  return (
    <>
      <Carteira saldo={d.saldo} pills={[['Carregar', 'plus', '/carteira'], ['Abrir carteira', 'wallet', '/carteira']]} />
      <Entrada rotulo="Visualizações dos meus produtos" inicio={{ t: 'vistas', id: '', nome: 'Visualizações' }} />
      <div className="dx-stats three"><Stat href="/encomendas" ic="box" l="Encomendas" v={s.totalOrders ?? 0} /><Stat href="/favoritos" ic="heart" l="Favoritos" v={s.totalFavorites ?? 0} /><Stat href="/carrinho" ic="cart" l="Carrinho" v={s.cartCount ?? 0} /></div>
      <Acoes l={[['Explorar', 'compass', '/produtos', { main: true }], ['Lojas', 'store', '/lojas'], ['Reels', 'video', '/reels'], ['Mensagens', 'chat', '/conversas', { badge: d.unread }]]} />
      <Nota href="/meu-bazar" ic="store" t="Venda no Sokofy" sub="Crie o seu Bazar em poucos minutos" />
      <Chips l={[['Favoritos', 'heart', '/favoritos'], ['Carrinho', 'cart', '/carrinho'], ['Comunidades', 'users', '/comunidades'], ['Ranking', 'star', '/ranking'], ['Convidar amigos', 'send', '/convites'], ['Suporte', 'chat', '/suporte']]} />
      {d.orders.length > 0 && <div className="dx-stats"><Stat href="/encomendas" ic="box" l="A caminho" v={n(d.orders, ['ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA'])} /><Stat href="/encomendas" ic="wallet" l="Gasto recente" v={mt(d.orders.filter((o) => o.status !== 'CANCELADA').reduce((a, o) => a + (Number(o.total) || 0), 0))} /></div>}
      <section><Cabeca t="Encomendas recentes" href="/encomendas" ver="Ver todas" />
        {d.orders.length ? <div className="dx-box">{d.orders.map((o) => (
          <Link key={o.id} className="dx-row" href={`/encomendas/${o.id}`}>
            {img(o) ? <span className="dx-row-i dx-row-ph"><img loading="lazy" decoding="async" src={cld(img(o), 96)} alt="" /></span> : <span className="dx-row-i" style={{ background: 'var(--blu-bg)', color: 'var(--blu)' }}><Icone n="box" s={18} /></span>}
            <span className="dx-row-t"><b>{o.items?.[0]?.name || 'Encomenda'}{o.items?.[0]?.qty ? ` ×${o.items[0].qty}` : ''}</b><small>{new Date(o.createdAt).toLocaleDateString('pt-MZ')} · Ref {String(o.id).slice(0, 8)}</small></span>
            <EstadoBadge status={o.status} ordem={o} />
          </Link>))}</div>
          : <div className="dx-empty"><div className="dx-empty-i"><Icone n="box" s={24} /></div><h3>Ainda não tem encomendas</h3><p>Quando comprar, acompanhe cada pedido aqui.</p><Link className="btn btn-primary" href="/produtos">Explorar produtos</Link></div>}
      </section>
      <section><Cabeca t="Para descobrir" href="/produtos" ver="Ver todos" /><div className="p-grid">{d.products.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>
    </>
  );
}

function Vendedor({ d, user }) {
  const { orders, bazar } = d;
  const feitas = orders.filter((o) => o.status === 'ENTREGUE'), validas = orders.filter((o) => o.status !== 'CANCELADA');
  const rev = feitas.reduce((a, o) => a + (Number(o.total) || 0), 0);
  const pend = n(orders, ['PENDENTE']);
  const conta = {};
  validas.forEach((o) => (o.items || []).forEach((i) => { const k = i.name || 'Produto'; conta[k] = (conta[k] || 0) + (Number(i.qty) || 1); }));
  const top = Object.entries(conta).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const linhas = [['PENDENTE', ['PENDENTE'], 'Aguardando', 'clock', 'var(--amb-bg)', 'var(--amb)'], ['ACEITE', ['ACEITE', 'EM_PREPARACAO'], 'Confirmados', 'checkCircle', 'var(--blu-bg)', 'var(--blu)'], ['EM_ENTREGA', ['EM_ENTREGA'], 'Enviados', 'box', 'var(--surf3)', 'var(--t2)'], ['ENTREGUE', ['ENTREGUE'], 'Entregues', 'check', 'var(--ok-bg)', 'var(--ok-fg)'], ['CANCELADA', ['CANCELADA'], 'Cancelados', 'close', 'var(--red-bg)', 'var(--red)']];
  return (
    <>
      <Carteira saldo={d.saldo} pills={[['Abrir carteira', 'wallet', '/carteira'], ['Histórico', 'clipboard', '/carteira/historico']]} />
      {pend > 0 && <section><Cabeca t="Requer atenção" /><div className="dx-stack"><Nota cls="warn" href="/encomendas?vista=vendas" ic="clock" t={`${pend} pedido${pend > 1 ? 's' : ''} à espera da sua resposta`} sub="Toque para ver os pedidos" /></div></section>}
      <Acoes l={[['Adicionar', 'plus', '/novo-produto', { main: true }], ['Produtos', 'box', '/meus-produtos'], ['Mensagens', 'chat', '/conversas', { badge: d.unread }], ['Favoritos', 'heart', '/favoritos']]} />
      <Chips l={[['Finanças', 'wallet', '/financas'], ['Os meus posts', 'clipboard', '/anuncios'], ['Rascunhos', 'pencil', '/rascunhos'], ['Comunidades', 'users', '/comunidades'], ['Ranking', 'star', '/ranking'], ['Convidar amigos', 'send', '/convites']]} />
      <section><Cabeca t="Pedidos" href="/encomendas?vista=vendas" ver="Ver todos" />
        <div className="dx-box">{linhas.map(([k, st, l, ic, bg, fg]) => <Link key={k} className="dx-row" href="/encomendas?vista=vendas"><span className="dx-row-i" style={{ background: bg, color: fg }}><Icone n={ic} s={18} w={2} /></span><span className="dx-row-t"><b>{l}</b></span><span className={`dx-count ${n(orders, st) ? '' : 'zero'}`}>{n(orders, st)}</span><Chev /></Link>)}</div>
      </section>
      <section><Cabeca t="O seu negócio" href="/meu-bazar" ver="Ver loja" />
        <div className="dx-stats"><Stat href="/meus-produtos" ic="box" l="Produtos" v={bazar._count?.products ?? 0} /><Stat href="/encomendas?vista=vendas" ic="cart" l="Pedidos" v={bazar._count?.orders ?? 0} /><Stat href="/financas" ic="wallet" l="Faturado" v={mt(rev)} /><Stat href="/meu-bazar" ic="star" l="Avaliação" v={user?.ratingCount ? Number(user.rating || 0).toFixed(1) : 'Novo'} /></div>
      </section>
      {orders.length > 0 && <section><Cabeca t="Vendas" href="/financas" ver="Finanças" />
        <div className="dx-stats three" style={{ marginBottom: 8 }}><Stat small href="/financas" l="Ticket médio" v={mt(feitas.length ? Math.round(rev / feitas.length) : 0)} /><Stat small href="/encomendas?vista=vendas" l="Entregues" v={`${Math.round((feitas.length / orders.length) * 100)}%`} /><Stat small href="/encomendas?vista=vendas" l="Em curso" v={n(orders, CURSO)} /></div>
        <Semana orders={validas} />
      </section>}
      {top.length > 0 && <section><Cabeca t="Mais vendidos" href="/meus-produtos" ver="Produtos" /><div className="dx-panel">{top.map(([nome, q], i) => <div key={nome} className="dx-top-i"><span className="dx-rank">{i + 1}</span><b>{nome}</b><span>{q} un.</span></div>)}</div></section>}
      <section><Cabeca t="Compras" /><div className="dx-stack"><Nota href="/encomendas" ic="cart" t="As minhas compras" sub="Acompanhe o que comprou e o seu carrinho" /></div></section>
      <Nota href="/premium" ic="star" t={user?.isPremium ? 'Conta Premium activa' : 'Passe a Premium'} sub={user?.isPremium ? 'Os seus produtos e a sua loja estão em destaque' : 'Destaca os seus produtos e vende mais'} />
    </>
  );
}

export default function DashboardView() {
  const { user } = useSession();
  const [d, setD] = useState(null);
  const [erro, setErro] = useState(false);
  const abrir = useCallback(() => { setErro(false); setD(null); carregar().then(setD).catch(() => setErro(true)); }, []);
  useEffect(() => { abrir(); }, [abrir]);
  return (
    <div className="dx">
      <Onboarding />
      <h1 className="dx-sr">Dashboard</h1>
      {erro ? <div className="dx-empty" role="alert"><p>Não foi possível abrir o painel.</p><button type="button" className="btn btn-primary" onClick={abrir}>Tentar de novo</button></div>
        : !d ? <div aria-busy="true" aria-label="A carregar o dashboard"><div className="dx-sk" style={{ height: 168, borderRadius: 24, marginBottom: 12 }} /><div className="dx-sk" style={{ height: 200 }} /></div>
          : d.bazar ? <Vendedor d={d} user={user} /> : <Comprador d={d} />}
    </div>
  );
}
