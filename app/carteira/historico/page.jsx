import '../vanilla.css';
import RequireAuth from '@/components/auth/RequireAuth';
import HistoricoCarteira from '@/components/comercio/HistoricoCarteira';
export const metadata = { title: 'Movimentos da carteira', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-wl pg-body hm"><HistoricoCarteira /></div></RequireAuth>; }
