import '@/app/styles/vanilla/pages/lista.css';
import ListaCompras from '@/components/lista/ListaCompras';
export const metadata = { title: 'Lista de compras', description: 'A sua lista de compras com total estimado.', robots: { index: false, follow: false } };
export default function Page() {
  return <div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Lista de compras</h1><p className="nx-sub">Anote o que precisa e procure no Sokofy num toque.</p><ListaCompras /></div>;
}
