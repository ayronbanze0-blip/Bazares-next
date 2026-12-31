import RequireAuth from '@/components/auth/RequireAuth';
import Candidatar from '@/components/vagas-candidatar';
export const metadata = { title: 'Candidatar-me', robots: { index: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><Candidatar id={id} /></RequireAuth>; }
