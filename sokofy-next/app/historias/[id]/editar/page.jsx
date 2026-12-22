import '@/app/styles/vanilla/pages/historias__id__editar.css';
import RequireAuth from '@/components/auth/RequireAuth';
import HistoriaEditor from '@/components/forms/HistoriaEditor';
export const metadata = { title: 'Editar história', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 920 }}><h1 className="nx-h">Editar história</h1><HistoriaEditor id={id} /></div></RequireAuth>; }
