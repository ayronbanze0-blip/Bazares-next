import '@/app/styles/vanilla/pages/admin__relatorios.css';
import AdminShell from '@/components/admin/AdminShell';
import AdminRelatorios from '@/components/admin/AdminRelatorios';
export const metadata = { title: 'Admin · Relatórios', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">Relatórios</h1><AdminRelatorios /></AdminShell>; }
