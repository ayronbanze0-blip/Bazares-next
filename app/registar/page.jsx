import RegisterForm from '@/components/auth/RegisterForm';
import { caminhoSeguro } from '@/lib/session-server';
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Criar conta', robots: { index: false, follow: true } };
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return <div className="nx-auth"><RegisterForm next={caminhoSeguro(pick(sp.next), '') || undefined} /></div>;
}
