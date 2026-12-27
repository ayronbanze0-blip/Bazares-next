import ProductCard from '@/components/ProductCard';
import { request } from '@/lib/api';

// Produtos relacionados (mesma categoria) e mais da mesma loja. Servidor: falha de rede só esconde a secção.
export async function carregarRelacionados(productId) {
  const [rel, loja] = await Promise.allSettled([
    request('GET', `/products/${encodeURIComponent(productId)}/related`, { next: { revalidate: 300 } }),
    request('GET', `/products/${encodeURIComponent(productId)}/seller-products`, { params: { limit: 6 }, next: { revalidate: 300 } }),
  ]);
  const a = rel.status === 'fulfilled' ? (rel.value?.data?.products || []).slice(0, 8) : [];
  const idsA = new Set(a.map((p) => p.id));
  const b = loja.status === 'fulfilled' ? (loja.value?.data?.products || []).filter((p) => !idsA.has(p.id)).slice(0, 6) : [];
  return { a, b };
}

export default function Relacionados({ dados }) {
  const { a, b } = dados || { a: [], b: [] };
  if (!a.length && !b.length) return null;
  return (
    <>
      {a.length > 0 && <section><h2 className="nx-sec">Produtos relacionados</h2><div className="p-grid">{a.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
      {b.length > 0 && <section><h2 className="nx-sec">Mais desta loja</h2><div className="p-grid">{b.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
    </>
  );
}
