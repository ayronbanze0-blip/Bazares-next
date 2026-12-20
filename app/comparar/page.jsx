import CompararView from '@/components/home/CompararView';
export const metadata = { title: 'Comparar produtos', robots: { index: false, follow: true } };
export default function Page() { return <div className="nx-wrap"><h1 className="nx-h">Comparar produtos</h1><CompararView /></div>; }
