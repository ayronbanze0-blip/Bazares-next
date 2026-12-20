import Link from 'next/link';
import { request } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import StoreCard from '@/components/StoreCard';
import BannersExplorar from '@/components/home/BannersExplorar';
import { CATS, slugCat } from '@/lib/categorias';

export const metadata = { title: 'Explorar', description: 'Descubra produtos em alta, lojas bem avaliadas e categorias na Sokofy.', alternates: { canonical: '/explorar' } };
const ok = (r) => (r.status === 'fulfilled' ? r.value?.data : null);

export default async function Explorar() {
  const [p, l, ov, dest] = await Promise.allSettled([
    request('GET', '/products', { params: { sort: 'sales', limit: 10 }, next: { revalidate: 120 } }),
    request('GET', '/bazars', { params: { sort: 'rating', limit: 6 }, next: { revalidate: 120 } }),
    request('GET', '/products/categories-overview', { next: { revalidate: 1800 } }),
    request('GET', '/products/featured', { next: { revalidate: 120 } }),
  ]);
  // Categorias com produtos, da maior para a menor (como a secção "em alta" do vanilla); sem dados, ficam só os atalhos.
  const comContagem = (ok(ov)?.categories || []).filter((c) => c.count > 0).sort((a, b) => b.count - a.count).slice(0, 8);
  const destaques = ok(dest)?.products || [];
  const prods = ok(p)?.products || [], lojas = ok(l)?.bazars || [];
  return (
    <div className="nx-wrap">
      <h1 className="nx-h">Explorar</h1>
      <BannersExplorar />
      {comContagem.length > 0 && <><h2 className="nx-sec">Categorias em alta</h2><div className="nx-chips">{comContagem.map((c) => { const k = CATS.find((x) => x.l === c.category); return k ? <Link key={c.category} href={`/produtos?categoria=${slugCat(k.l)}`}>{c.category} ({c.count})</Link> : null; })}</div></>}
      {destaques.length > 0 && <><h2 className="nx-sec">Em destaque</h2><div className="p-grid">{destaques.slice(0, 8).map((x) => <ProductCard key={x.id} p={x} />)}</div></>}
      <div className="nx-chips">{CATS.map((c) => <Link key={c.l} href={`/produtos?categoria=${slugCat(c.l)}`}>{c.l}</Link>)}</div>
      {prods.length > 0 && <><h2 className="nx-sec">Mais vendidos</h2><div className="p-grid">{prods.map((x) => <ProductCard key={x.id} p={x} />)}</div></>}
      {lojas.length > 0 && <><h2 className="nx-sec">Lojas bem avaliadas</h2><div className="nx-lojas">{lojas.map((b) => <StoreCard key={b.id} b={b} />)}</div><p style={{ textAlign: 'center' }}><Link className="btn btn-o" href="/lojas">Ver todas as lojas</Link></p></>}
      <p style={{ textAlign: 'center', marginTop: 16 }}><Link className="btn btn-p" href="/reels">Ver reels</Link></p>
    </div>
  );
}
