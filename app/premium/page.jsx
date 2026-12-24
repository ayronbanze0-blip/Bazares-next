import RequireAuth from '@/components/auth/RequireAuth';
import PremiumView from '@/components/financeiro/PremiumView';
import './premium.css';
export const metadata = { title: 'Conta Premium', robots: { index: false, follow: false } };
// Premium = premium.html do www (ronda 208c). Exige sessão.
export default function Page() { return <RequireAuth><PremiumView /></RequireAuth>; }
