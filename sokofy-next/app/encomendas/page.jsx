import RequireAuth from '@/components/auth/RequireAuth';
import EncomendasView from '@/components/comercio/EncomendasView';
export const metadata = { title: 'As minhas encomendas', robots: { index: false, follow: false } };

export default async function Page({ searchParams }) { const sp = await searchParams; const v = Array.isArray(sp.vista) ? sp.vista[0] : sp.vista; return <RequireAuth><div className="nx-wrap"><h1 className="nx-h">Encomendas</h1><EncomendasView vistaInicial={v} /></div></RequireAuth>; }
