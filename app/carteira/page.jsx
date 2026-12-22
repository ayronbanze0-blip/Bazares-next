import '@/app/styles/vanilla/pages/carteira.css';
import RequireAuth from '@/components/auth/RequireAuth';
import CarteiraView from '@/components/comercio/CarteiraView';

export const metadata = { title: 'Carteira', robots: { index: false, follow: false } };

export default function Page() { return <RequireAuth><div className="pg-wl pg-body hm"><CarteiraView /></div></RequireAuth>; }
