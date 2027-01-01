import RequireAuth from '@/components/auth/RequireAuth';
import EventoPagina from '@/components/eventos/Pagina';
import '../../escrow.css';
export const metadata = { title: 'Evento' };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><EventoPagina id={id} /></RequireAuth>; }
