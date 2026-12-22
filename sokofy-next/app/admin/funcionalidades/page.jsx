import '@/app/styles/vanilla/pages/admin__funcionalidades.css';
import AdminShell from '@/components/admin/AdminShell';
import Funcionalidades from '@/components/admin/Funcionalidades';
export const metadata = { title: 'Admin · funcionalidades', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><Funcionalidades /></AdminShell>; }
