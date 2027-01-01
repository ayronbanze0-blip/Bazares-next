import RequireAuth from '@/components/auth/RequireAuth';
import Comunidade from '@/components/social/Comunidade';
import './vanilla.css';
import './feed.css';
export const metadata = { title: 'Grupo', robots: { index: false, follow: true } };
export default async function Page({ params }) { const { slug } = await params; return <RequireAuth><div className="pg-com"><Comunidade slug={slug} /></div></RequireAuth>; }
