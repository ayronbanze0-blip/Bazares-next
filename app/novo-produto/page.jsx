import TopoCriar from '@/components/criacao/TopoCriar';
import RequireAuth from '@/components/auth/RequireAuth';
import ProdutoForm from '@/components/forms/ProdutoForm';
import './vanilla.css';
export const metadata = { title: 'Novo produto', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="sk-criar pg-np pg-body hm"><TopoCriar tipo="produto" titulo="Novo produto" texto="Boas fotos e um preço claro vendem mais depressa." /><ProdutoForm /></div></RequireAuth>; }
