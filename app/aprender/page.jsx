import RequireAuth from '@/components/auth/RequireAuth';
import Aprender from '@/components/Aprender';
export const metadata = { title: 'Soko Learn' };
export default function Page() { return <RequireAuth><Aprender /></RequireAuth>; }
