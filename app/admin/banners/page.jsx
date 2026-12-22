import '@/app/styles/vanilla/pages/admin__banners.css';
import AdminShell from '@/components/admin/AdminShell';
import AdminLista from '@/components/admin/AdminLista';
export const metadata = { title: 'Admin · banners', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><AdminLista nome="banners" /></AdminShell>; }
