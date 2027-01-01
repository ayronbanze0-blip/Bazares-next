import RequireAuth from '@/components/auth/RequireAuth';
import Contratar from '@/components/servicos/Contratar';
export const metadata = { title: 'Contratar serviço', robots: { index: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><Contratar id={id} /></RequireAuth>; }
