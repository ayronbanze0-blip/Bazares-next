import '@/app/styles/vanilla/pages/mais.css';
import RequireAuth from '@/components/auth/RequireAuth';
import { MaisHub } from '@/components/mais/Mais';
export const metadata = { title: 'Mais', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><h1 className="nx-h">Mais</h1><MaisHub /></div></RequireAuth>; }
