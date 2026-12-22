import '@/app/styles/vanilla/pages/mais__id.css';
import RequireAuth from '@/components/auth/RequireAuth';
import { MaisSecao } from '@/components/mais/Mais';
export const metadata = { title: 'Mais', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><MaisSecao id={id} /></div></RequireAuth>; }
