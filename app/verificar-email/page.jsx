import '@/app/styles/vanilla/pages/verificar_email.css';
import VerifyForm from '@/components/auth/VerifyForm';
import { caminhoSeguro } from '@/lib/session-server';
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Verificar email', robots: { index: false, follow: true } };
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return <div className="nx-auth"><VerifyForm email={pick(sp.email)} /></div>;
}
