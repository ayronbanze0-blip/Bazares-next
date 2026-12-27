import '../pessoa/[id]/pessoa.css';
import './perfil.css';
import RequireAuth from '@/components/auth/RequireAuth';
import MeuPerfil from '@/components/perfil/MeuPerfil';
export const metadata = { title: 'Perfil', robots: { index: false, follow: true } };
// Perfil = pessoa.html do www em modo próprio. Exige sessão.
export default function Page() { return <RequireAuth><MeuPerfil /></RequireAuth>; }
