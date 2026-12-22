import '@/app/styles/vanilla/pages/encomendas.css';
import RequireAuth from '@/components/auth/RequireAuth';
import EncomendasView from '@/components/comercio/EncomendasView';
export const metadata = { title: 'As minhas encomendas', robots: { index: false, follow: false } };

export default async function Page({ searchParams }) { const sp = await searchParams; const v = Array.isArray(sp.vista) ? sp.vista[0] : sp.vista; return <RequireAuth><EncomendasView vistaInicial={v} /></RequireAuth>; }
