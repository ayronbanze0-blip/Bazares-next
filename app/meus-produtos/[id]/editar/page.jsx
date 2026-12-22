import '@/app/styles/vanilla/pages/meus_produtos__id__editar.css';
import RequireAuth from '@/components/auth/RequireAuth';
import ProdutoForm from '@/components/forms/ProdutoForm';
export const metadata = { title: 'Editar produto', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Editar produto</h1><ProdutoForm id={id} /></div></RequireAuth>; }
