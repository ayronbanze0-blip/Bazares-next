import '@/app/styles/vanilla/pages/financas.css';
import RequireAuth from '@/components/auth/RequireAuth';
import FinancasVendedor from '@/components/financeiro/FinancasVendedor';
export const metadata = { title: 'As minhas finanças', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="nx-wrap"><h1 className="nx-h">As minhas finanças</h1><FinancasVendedor /></div></RequireAuth>; }
