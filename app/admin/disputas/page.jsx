import AdminShell from '@/components/admin/AdminShell';
import AdminDisputas from '@/components/admin/AdminDisputas';
import DisputasPagamentos from '@/components/admin/DisputasPagamentos';
import DisputasServicos from '@/components/admin/DisputasServicos';
export const metadata = { title: 'Admin · disputas', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminDisputas /><DisputasServicos /><DisputasPagamentos /></AdminShell>; }
