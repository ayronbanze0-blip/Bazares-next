import RequireAuth from '@/components/auth/RequireAuth';
import AnuncioEditor from '@/components/forms/AnuncioEditor';
import './vanilla.css';
export const metadata = { title: 'Novo post', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-an pg-body hm"><AnuncioEditor /></div></RequireAuth>; }
