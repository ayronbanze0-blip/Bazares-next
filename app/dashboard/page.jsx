import RequireAuth from '@/components/auth/RequireAuth';
import DashboardView from '@/components/home/DashboardView';
export const metadata = { title: 'Painel', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 720 }}><h1 className="nx-h">Painel</h1><DashboardView /></div></RequireAuth>; }
