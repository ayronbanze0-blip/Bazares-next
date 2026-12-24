import RequireAuth from '@/components/auth/RequireAuth';
import MeuFeed from '@/components/social/MeuFeed';
export const metadata = { title: 'O meu feed', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-body hm"><h1 className="nx-h">O meu feed</h1><MeuFeed /></div></RequireAuth>; }
