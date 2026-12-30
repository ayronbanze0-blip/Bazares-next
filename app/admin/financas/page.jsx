import AdminShell from '@/components/admin/AdminShell';
import { AdminFinancas } from '@/components/admin/AdminFinancasPremium';
export const metadata = { title: 'Admin · finanças', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminFinancas /></AdminShell>; }
