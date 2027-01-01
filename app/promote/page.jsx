import RequireAuth from '@/components/auth/RequireAuth';
import Promote from '@/components/Promote';
export const metadata = { title: 'Sokofy Promote' };
export default function Page() { return <RequireAuth><Promote /></RequireAuth>; }
