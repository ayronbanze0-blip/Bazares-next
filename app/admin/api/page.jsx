import AdminShell from '@/components/admin/AdminShell';
import AdminApi from '@/components/admin/AdminApi';
export const metadata = { title: 'Admin · API', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminApi /></AdminShell>; }
