import AdminShell from '@/components/admin/AdminShell';
import AdminPrecos from '@/components/admin/AdminPrecos';
export const metadata = { title: 'Admin · preços', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminPrecos /></AdminShell>; }
