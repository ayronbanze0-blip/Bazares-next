'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { mt } from '@/lib/format';
import Onboarding from '@/components/auth/Onboarding';

const tenta = (p, params) => request('GET', p, { params }).then((r) => r?.data || {}).catch(() => ({}));

export default function DashboardView() {
  const { user } = useSession();
  const [d, setD] = useState(null);
  useEffect(() => {
    Promise.all([tenta('/users/me/stats'), tenta('/bazars/me'), tenta('/orders/received', { limit: 100 }), tenta('/orders/mine', { limit: 4 })]).then(([stats, bz, rec, mine]) => setD({ stats: stats.stats || stats, bazar: bz.bazar || null, rec: rec.orders || [], mine: mine.orders || [] }));
  }, []);
  if (!d) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const pend = d.rec.filter((o) => ['PENDING', 'PAID', 'CONFIRMED'].includes(o.status)).length;
  const s = d.stats || {};
  const cel = (l, v) => <div key={l} className="cart-sum-row"><span>{l}</span><b>{v}</b></div>;
  return (
    <>
      <Onboarding />
      <p className="nx-sub">Olá, {String(user?.name || '').split(' ')[0]}.</p>
      <div className="cart-summary" style={{ display: 'grid', gap: 6 }}>
        {cel('Encomendas recebidas', d.rec.length)}
        {cel('Por tratar', pend)}
        {s.totalSales != null && cel('Vendas', mt(s.totalSales))}
        {s.products != null && cel('Produtos', s.products)}
      </div>
      <h2 className="nx-sec">Acções</h2>
      <div className="nx-chips" style={{ flexWrap: 'wrap' }}>
        <Link href="/encomendas?vista=vendas">Vendas</Link><Link href="/meus-produtos">Meus produtos</Link><Link href="/novo-produto">+ Novo produto</Link><Link href="/anuncios">Anúncios</Link><Link href="/meu-bazar">O meu Bazar</Link><Link href="/carteira">Carteira</Link><Link href="/convites">Referidos</Link>
        {d.bazar && <Link href={`/loja/${d.bazar.slug || d.bazar.id}`}>Ver a minha loja</Link>}
      </div>
      {d.mine.length > 0 && <><h2 className="nx-sec">Últimas compras</h2><div style={{ display: 'grid', gap: 6 }}>{d.mine.map((o) => <Link key={o.id} className="cart-sum-row" href={`/encomendas/${o.id}`} style={{ color: 'inherit', textDecoration: 'none' }}><span>#{String(o.id).slice(-6)} · {o.status}</span><b>{mt(o.total ?? o.totalAmount ?? 0)}</b></Link>)}</div></>}
    </>
  );
}
