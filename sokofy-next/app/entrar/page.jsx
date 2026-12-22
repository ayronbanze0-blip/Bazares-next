import '@/app/styles/vanilla/pages/entrar.css';

import LoginForm from '@/components/auth/LoginForm';
import { caminhoSeguro } from '@/lib/session-server';
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Entrar', robots: { index: false, follow: true } };
// Login = login.html do www (ronda 208c): o DOM e o CSS vêm do original (auth-page, auth-card-v3, af-*).
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return <LoginForm next={caminhoSeguro(pick(sp.next), '') || undefined} email={pick(sp.email)} />;
}
