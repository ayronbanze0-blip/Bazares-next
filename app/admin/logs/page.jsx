import AdminShell from '@/components/admin/AdminShell';
import AdminLista from '@/components/admin/AdminLista';
export const metadata = { title: 'Admin · logs', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminLista nome="logs" /></AdminShell>; }
