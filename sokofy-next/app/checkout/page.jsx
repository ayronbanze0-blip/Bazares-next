import '@/app/styles/vanilla/pages/checkout.css';
import RequireAuth from '@/components/auth/RequireAuth';
import CheckoutView from '@/components/comercio/CheckoutView';
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Finalizar compra', robots: { index: false, follow: false } };
export default async function Checkout({ searchParams }) {
  const sp = await searchParams;
  return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Finalizar compra</h1><CheckoutView produto={pick(sp.produto)} qtd={pick(sp.qtd)} item={pick(sp.item)} /></div></RequireAuth>;
}
