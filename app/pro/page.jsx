import RequireAuth from '@/components/auth/RequireAuth';
import Pro from '@/components/Pro';
export const metadata = { title: 'Sokofy Pro' };
export default function Page() { return <RequireAuth><Pro /></RequireAuth>; }
