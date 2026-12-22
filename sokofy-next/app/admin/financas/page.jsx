import '@/app/styles/vanilla/pages/admin__financas.css';
import AdminShell from '@/components/admin/AdminShell';
import { AdminFinancas } from '@/components/admin/AdminFinancasPremium';
export const metadata = { title: 'Admin · finanças', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">Finanças da plataforma</h1><AdminFinancas /></AdminShell>; }
