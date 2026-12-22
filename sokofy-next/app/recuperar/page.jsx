import '@/app/styles/vanilla/pages/recuperar.css';
import RecoverForm from '@/components/auth/RecoverForm';
import { caminhoSeguro } from '@/lib/session-server';
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Recuperar senha', robots: { index: false, follow: true } };
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return <div className="nx-auth"><RecoverForm  /></div>;
}
