import RequireAuth from '@/components/auth/RequireAuth';
import Amigos from '@/components/social/Amigos';
export const metadata = { title: 'Amigos', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><h1 className="nx-h">Amigos</h1><Amigos /></div></RequireAuth>; }
