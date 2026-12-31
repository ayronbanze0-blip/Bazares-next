import RequireAuth from '@/components/auth/RequireAuth';
import ConvitesView from '@/components/perfil/ConvitesView';
export const metadata = { title: 'Programa de referidos', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-body hm" style={{ maxWidth: 560 }}><header className="hm-head"><h1>Programa de Referidos</h1><p>Partilhe o seu link e ganhe comissões sobre as vendas dos seus referidos</p></header><ConvitesView /></div></RequireAuth>; }
