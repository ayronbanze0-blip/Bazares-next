import '@/app/styles/vanilla/pages/admin__carteiras.css';
import AdminShell from '@/components/admin/AdminShell';
import AdminCarteira from '@/components/admin/AdminCarteira';
export const metadata = { title: 'Admin · carteiras', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">Carteiras</h1><AdminCarteira /></AdminShell>; }
