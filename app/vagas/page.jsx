import RequireAuth from '@/components/auth/RequireAuth';
import Vagas from '@/components/Vagas';
export const metadata = { title: 'Sokofy Jobs' };
export default function Page() { return <RequireAuth><Vagas /></RequireAuth>; }
