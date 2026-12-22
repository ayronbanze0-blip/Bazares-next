import '@/app/styles/vanilla/pages/novo_produto.css';
import RequireAuth from '@/components/auth/RequireAuth';
import ProdutoForm from '@/components/forms/ProdutoForm';

export const metadata = { title: 'Novo produto', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-np nx-wrap"><h1 className="nx-h">Novo produto</h1><ProdutoForm /></div></RequireAuth>; }
