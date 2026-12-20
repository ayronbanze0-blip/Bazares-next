import LoginForm from '@/components/auth/LoginForm';
import { caminhoSeguro } from '@/lib/session-server';
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Entrar', robots: { index: false, follow: true } };
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return <div className="nx-auth"><LoginForm next={caminhoSeguro(pick(sp.next), '') || undefined} email={pick(sp.email)} /></div>;
}
