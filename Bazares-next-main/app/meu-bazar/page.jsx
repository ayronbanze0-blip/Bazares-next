import RequireAuth from '@/components/auth/RequireAuth';
import MeuBazar from '@/components/forms/MeuBazar';
export const metadata = { title: 'O meu Bazar', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-body hm" style={{ maxWidth: 560 }}><h1 className="nx-h">O meu Bazar</h1><MeuBazar /></div></RequireAuth>; }
