import '@/app/styles/vanilla/pages/carrinho.css';
import RequireAuth from '@/components/auth/RequireAuth';
import CarrinhoView from '@/components/comercio/CarrinhoView';
export const metadata = { title: 'Carrinho', robots: { index: false, follow: false } };
export default function Carrinho() { return <RequireAuth><div className="nx-wrap"><h1 className="nx-h">Carrinho</h1><CarrinhoView /></div></RequireAuth>; }
