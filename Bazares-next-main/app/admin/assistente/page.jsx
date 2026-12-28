import AdminShell from '@/components/admin/AdminShell';
import AdminAssistente from '@/components/admin/AdminAssistente';
export const metadata = { title: 'Admin · Assistente', robots: { index: false, follow: false } };
export default function Page() { return <AdminShell><h1 className="nx-h">Assistente</h1><AdminAssistente /></AdminShell>; }
