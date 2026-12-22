import RequireAuth from '@/components/auth/RequireAuth';
import ProdutoForm from '@/components/forms/ProdutoForm';
export const metadata = { title: 'Novo produto', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Novo produto</h1><ProdutoForm /></div></RequireAuth>; }
