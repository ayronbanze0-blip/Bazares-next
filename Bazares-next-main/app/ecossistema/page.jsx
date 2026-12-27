import Link from 'next/link';
import Barra from '@/components/ecossistema/Barra';
import Ecossistema from '@/components/ecossistema/Ecossistema';
export const metadata = { title: 'Ecossistema Sokofy' };
export default function Page() { return <div className="pg-body hm" style={{ maxWidth: 640 }}><Barra /><h1 className="nx-h">Ecossistema Sokofy</h1><Link className="btn btn-outline btn-block" href="/ecossistema/painel">Abrir o meu painel</Link><Ecossistema /></div>; }
