import RequireAuth from '@/components/auth/RequireAuth';
import Painel from '@/components/ecossistema/Painel';
export const metadata = { title: 'O seu painel', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><Painel /></RequireAuth>; }
