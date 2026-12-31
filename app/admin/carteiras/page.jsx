import AdminShell from '@/components/admin/AdminShell';
import AdminCarteira from '@/components/admin/AdminCarteira';
export const metadata = { title: 'Admin · carteiras', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminCarteira /></AdminShell>; }
