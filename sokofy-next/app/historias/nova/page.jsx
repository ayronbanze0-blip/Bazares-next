import '@/app/styles/vanilla/pages/historias__nova.css';
import RequireAuth from '@/components/auth/RequireAuth';
import HistoriaEditor from '@/components/forms/HistoriaEditor';
export const metadata = { title: 'Nova história', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 920 }}><h1 className="nx-h">Criar história</h1><p className="nx-sub">Fica visível 24 horas e depois desaparece automaticamente.</p><HistoriaEditor /></div></RequireAuth>; }
