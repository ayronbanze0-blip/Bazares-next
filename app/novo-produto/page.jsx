import RequireAuth from '@/components/auth/RequireAuth';
import ProdutoForm from '@/components/forms/ProdutoForm';
import './vanilla.css';
export const metadata = { title: 'Novo produto', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-np pg-body hm"><ProdutoForm /></div></RequireAuth>; }
