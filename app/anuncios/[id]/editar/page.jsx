import '../../novo/vanilla.css';
import RequireAuth from '@/components/auth/RequireAuth';
import AnuncioEditor from '@/components/forms/AnuncioEditor';
export const metadata = { title: 'Editar post', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="nx-wrap pg-an" style={{ maxWidth: 560 }}><h1 className="nx-h">Editar post</h1><AnuncioEditor id={id} /></div></RequireAuth>; }
