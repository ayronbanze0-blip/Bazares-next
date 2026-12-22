import RequireAuth from '@/components/auth/RequireAuth';
import Conversas from '@/components/social/Conversas';
export const metadata = { title: 'Mensagens', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><h1 className="nx-h">Mensagens</h1><Conversas /></div></RequireAuth>; }
