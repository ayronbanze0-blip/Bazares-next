import '@/app/styles/vanilla/pages/comunidades__slug.css';
import RequireAuth from '@/components/auth/RequireAuth';
import Comunidade from '@/components/social/Comunidade';

export const metadata = { title: 'Comunidade', robots: { index: false, follow: true } };
export default async function Page({ params }) { const { slug } = await params; return <RequireAuth><div className="pg-com nx-wrap"><Comunidade slug={slug} /></div></RequireAuth>; }
