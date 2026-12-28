import RequireAuth from '@/components/auth/RequireAuth';
import NotificacoesView from '@/components/NotificacoesView';
export const metadata = { title: 'Notificações', robots: { index: false, follow: false } };
export default function Notificacoes() { return <RequireAuth><div id="view" className="pg-body hm"><NotificacoesView /></div></RequireAuth>; }
