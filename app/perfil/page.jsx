import RequireAuth from '@/components/auth/RequireAuth';
import PerfilView from '@/components/auth/PerfilView';
export const metadata = { title: 'O meu perfil', robots: { index: false, follow: false } };
export default function Perfil() { return <RequireAuth><PerfilView /></RequireAuth>; }
