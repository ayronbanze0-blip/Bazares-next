import '@/app/styles/vanilla/pages/dashboard.css';
import RequireAuth from '@/components/auth/RequireAuth';
import DashboardView from '@/components/home/DashboardView';

export const metadata = { title: 'Painel', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-dx pg-body hm"><DashboardView /></div></RequireAuth>; }
