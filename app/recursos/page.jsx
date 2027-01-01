import RequireAuth from '@/components/auth/RequireAuth';
import Recursos from '@/components/Recursos';
export const metadata = { title: 'Conteúdo removido', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><Recursos /></RequireAuth>; }
