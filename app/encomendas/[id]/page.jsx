import RequireAuth from '@/components/auth/RequireAuth';
import EncomendaView from '@/components/comercio/EncomendaView';
export const metadata = { title: 'Encomenda', robots: { index: false, follow: false } };

export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 560 }}><EncomendaView id={id} /></div></RequireAuth>; }
