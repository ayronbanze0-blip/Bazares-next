import '@/app/styles/vanilla/pages/admin.css';
import AdminShell from '@/components/admin/AdminShell';
import Resumo from '@/components/admin/Resumo';
export const metadata = { title: 'Administração', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">Administração</h1><Resumo /></AdminShell>; }
