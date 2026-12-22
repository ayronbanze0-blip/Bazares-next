import '@/app/styles/vanilla/pages/kit_vendedor.css';
import RequireAuth from '@/components/auth/RequireAuth';
import KitVendedor from '@/components/vendedor/KitVendedor';
export const metadata = { title: 'Kit do vendedor', description: 'Cartão da loja, publicação, história e capa com a marca Sokofy e o código QR da sua loja.', robots: { index: false, follow: false } };
export default function Page() {
  return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Kit do vendedor</h1><p className="nx-sub">Cartão, publicação, história e capa com a marca Sokofy e o código QR da sua loja.</p><KitVendedor /></div></RequireAuth>;
}
