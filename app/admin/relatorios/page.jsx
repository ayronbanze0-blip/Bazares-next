import AdminShell from '@/components/admin/AdminShell';
import AdminRelatorios from '@/components/admin/AdminRelatorios';
export const metadata = { title: 'Admin · Relatórios', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminRelatorios /></AdminShell>; }
