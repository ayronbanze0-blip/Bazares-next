import AdminShell from '@/components/admin/AdminShell';
import RecursosRemocao from '@/components/admin/RecursosRemocao';
import AdminLista from '@/components/admin/AdminLista';
export const metadata = { title: 'Admin · denuncias', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminLista nome="denuncias" /><RecursosRemocao /></AdminShell>; }
