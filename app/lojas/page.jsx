import '@/app/styles/vanilla/pages/lojas.css';
import StoreCard from '@/components/StoreCard';
import { request } from '@/lib/api';

export const metadata = { title: 'Todos os Bazares', description: 'Lojas verificadas de Moçambique na Sokofy.', alternates: { canonical: '/lojas' } };

export default async function Lojas() {
  let lojas = [], erro = null;
  try { lojas = (await request('GET', '/bazars', { params: { limit: 40 }, next: { revalidate: 120 } }))?.data?.bazars || []; }
  catch (e) { erro = e?.message || 'Não foi possível carregar as lojas.'; }
  return (
    <div className="nx-wrap">
      <h1 className="nx-h">Todos os Bazares</h1>
      <p className="nx-sub">Lojas de Moçambique, com vendedores verificados.</p>
      {erro ? <div className="nx-empty"><p>{erro}</p></div> : lojas.length ? <div className="nx-lojas">{lojas.map((b) => <StoreCard key={b.id} b={b} />)}</div> : <div className="nx-empty"><h3>Ainda sem lojas</h3></div>}
    </div>
  );
}
