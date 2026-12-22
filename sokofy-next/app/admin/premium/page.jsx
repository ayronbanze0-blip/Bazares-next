import '@/app/styles/vanilla/pages/admin__premium.css';
import AdminShell from '@/components/admin/AdminShell';
import { AdminPremium } from '@/components/admin/AdminFinancasPremium';
export const metadata = { title: 'Admin · premium', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">Premium</h1><AdminPremium /></AdminShell>; }
