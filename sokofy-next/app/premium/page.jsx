import RequireAuth from '@/components/auth/RequireAuth';
import PremiumView from '@/components/financeiro/PremiumView';
export const metadata = { title: 'Conta Premium', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap"><h1 className="nx-h">Conta Premium</h1><PremiumView /></div></RequireAuth>; }
