import '@/app/styles/vanilla/pages/notificacoes.css';
import RequireAuth from '@/components/auth/RequireAuth';
import NotificacoesView from '@/components/NotificacoesView';
export const metadata = { title: 'Notificações', robots: { index: false, follow: false } };
export default function Notificacoes() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><h1 className="nx-h">Notificações</h1><NotificacoesView /></div></RequireAuth>; }
