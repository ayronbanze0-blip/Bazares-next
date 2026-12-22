import '@/app/styles/vanilla/pages/comunidades__nova.css';
import RequireAuth from '@/components/auth/RequireAuth';
import ComunidadeForm from '@/components/forms/ComunidadeForm';
export const metadata = { title: 'Nova comunidade', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Nova comunidade</h1><ComunidadeForm /></div></RequireAuth>; }
