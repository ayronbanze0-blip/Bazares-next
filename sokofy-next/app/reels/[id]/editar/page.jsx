import '@/app/styles/vanilla/pages/reels__id__editar.css';
import RequireAuth from '@/components/auth/RequireAuth';
import ReelEditor from '@/components/forms/ReelEditor';
export const metadata = { title: 'Editar reel', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 920 }}><h1 className="nx-h">Editar reel</h1><ReelEditor id={id} /></div></RequireAuth>; }
