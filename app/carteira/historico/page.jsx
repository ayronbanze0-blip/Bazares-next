import '@/app/styles/vanilla/pages/carteira__historico.css';
import RequireAuth from '@/components/auth/RequireAuth';
import HistoricoCarteira from '@/components/comercio/HistoricoCarteira';
export const metadata = { title: 'Movimentos da carteira', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><h1 className="nx-h">Movimentos da carteira</h1><HistoricoCarteira /></div></RequireAuth>; }
