import '@/app/styles/vanilla/pages/convites.css';
import RequireAuth from '@/components/auth/RequireAuth';
import ConvitesView from '@/components/perfil/ConvitesView';
export const metadata = { title: 'Programa de referidos', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Programa de Referidos</h1><p className="nx-sub">Partilhe o seu link e ganhe comissões sobre as vendas dos seus referidos.</p><ConvitesView /></div></RequireAuth>; }
