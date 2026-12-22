import '@/app/styles/vanilla/pages/admin__monitorizacao.css';
import AdminShell from '@/components/admin/AdminShell';
import AdminMonitorizacao from '@/components/admin/AdminMonitorizacao';
export const metadata = { title: 'Admin · Monitorização', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">Monitorização</h1><AdminMonitorizacao /></AdminShell>; }
