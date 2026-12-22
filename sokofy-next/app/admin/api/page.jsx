import '@/app/styles/vanilla/pages/admin__api.css';
import AdminShell from '@/components/admin/AdminShell';
import AdminApi from '@/components/admin/AdminApi';
export const metadata = { title: 'Admin · API', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">API — Endpoints</h1><AdminApi /></AdminShell>; }
