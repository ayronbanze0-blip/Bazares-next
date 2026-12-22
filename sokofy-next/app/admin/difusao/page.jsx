import '@/app/styles/vanilla/pages/admin__difusao.css';
import AdminShell from '@/components/admin/AdminShell';
import Difusao from '@/components/admin/Difusao';
export const metadata = { title: 'Admin · difusao', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><Difusao /></AdminShell>; }
