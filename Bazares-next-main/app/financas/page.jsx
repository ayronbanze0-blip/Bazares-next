import RequireAuth from '@/components/auth/RequireAuth';
import FinancasVendedor from '@/components/financeiro/FinancasVendedor';
export const metadata = { title: 'As minhas finanças', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-body hm"><header className="hm-head"><h1>Painel Financeiro</h1><p>Acompanhe as suas receitas e encomendas</p></header><FinancasVendedor /></div></RequireAuth>; }
