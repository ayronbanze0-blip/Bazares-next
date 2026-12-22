import '@/app/styles/vanilla/pages/definicoes.css';
import RequireAuth from '@/components/auth/RequireAuth';
import DefinicoesView from '@/components/auth/DefinicoesView';
export const metadata = { title: 'Definições', robots: { index: false, follow: false } };
export default function Definicoes() { return <RequireAuth><DefinicoesView /></RequireAuth>; }
