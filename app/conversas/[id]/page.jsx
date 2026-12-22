import RequireAuth from '@/components/auth/RequireAuth';
import Conversa from '@/components/social/Conversa';
export const metadata = { title: 'Conversa', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><Conversa id={id} /></div></RequireAuth>; }
