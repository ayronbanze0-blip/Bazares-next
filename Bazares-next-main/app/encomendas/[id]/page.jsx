import RequireAuth from '@/components/auth/RequireAuth';
import EncomendaView from '@/components/comercio/EncomendaView';
import '../encomendas.css';
export const metadata = { title: 'Encomenda', robots: { index: false, follow: false } };
// Detalhe da encomenda = order-detail.html do www (ronda 208c).
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><EncomendaView id={id} /></RequireAuth>; }
