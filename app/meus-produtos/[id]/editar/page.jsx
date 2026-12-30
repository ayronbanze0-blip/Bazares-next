import RequireAuth from '@/components/auth/RequireAuth';
import ProdutoForm from '@/components/forms/ProdutoForm';
import '../../../novo-produto/vanilla.css';
export const metadata = { title: 'Editar produto', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="pg-np pg-body hm"><ProdutoForm id={id} /></div></RequireAuth>; }
