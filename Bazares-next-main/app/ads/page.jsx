import RequireAuth from '@/components/auth/RequireAuth';
import Ads from '@/components/Ads';
export const metadata = { title: 'Sokofy Ads' };
export default function Page() { return <RequireAuth><Ads /></RequireAuth>; }
