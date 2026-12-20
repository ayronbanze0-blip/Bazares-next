import RequireAuth from '@/components/auth/RequireAuth';
import CarteiraView from '@/components/comercio/CarteiraView';
export const metadata = { title: 'Carteira', robots: { index: false, follow: false } };

export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Carteira</h1><CarteiraView /></div></RequireAuth>; }
