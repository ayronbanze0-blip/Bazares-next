import AdminShell from '@/components/admin/AdminShell';
import AdminDisputas from '@/components/admin/AdminDisputas';
export const metadata = { title: 'Admin · disputas', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminDisputas /></AdminShell>; }
