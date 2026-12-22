import RequireAuth from '@/components/auth/RequireAuth';
import DashboardView from '@/components/home/DashboardView';
import './vanilla.css';
export const metadata = { title: 'Painel', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-dx pg-body hm"><DashboardView /></div></RequireAuth>; }
