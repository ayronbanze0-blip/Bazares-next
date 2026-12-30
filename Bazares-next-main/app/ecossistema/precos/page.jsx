import RequireAuth from '@/components/auth/RequireAuth';
import Precos from '@/components/ecossistema/Precos';
export const metadata = { title: 'Preços', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><Precos /></RequireAuth>; }
