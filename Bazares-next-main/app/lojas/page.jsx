import FiltroCartoes from '@/components/ui/FiltroCartoes';
import Link from 'next/link';
import CartaoBazar from '@/components/marketplace/CartaoBazar';
import Icone from '@/components/Icone';
import { request } from '@/lib/api';

export const metadata = { title: 'Todos os Bazares', description: 'Lojas verificadas de Moçambique na Sokofy.', alternates: { canonical: '/lojas' } };

export default async function Lojas() {
  let lojas = [], erro = null;
  try { lojas = (await request('GET', '/bazars', { params: { limit: 40 }, next: { revalidate: 120 } }))?.data?.bazars || []; }
  catch (e) { erro = e?.message || 'Não foi possível carregar as lojas.'; }
  return (
    <div className="pg-body hm">
      <div className="pg-hero pg-hero--compact"><div className="pg-hero-content">
        <div className="section-pill"><Icone n="store" s={14} w={2} /> Lojas</div>
        <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Todos os Bazares</h1>
        <p>Explore as lojas dos nossos vendedores verificados</p>
        <div className="trust-strip" style={{ margin: '8px 0 12px', gap: 12 }}>
          <span className="trust-item"><Icone n="check" s={14} w={2} /> Identidade e loja verificadas</span>
          <span className="trust-item"><Icone n="star" s={14} w={2} /> Avaliações reais de compradores</span>
        </div>
      </div></div>
      {lojas.length ? <div style={{ fontSize: 14, color: 'var(--t2)', marginBottom: 14, fontWeight: 500 }}><strong style={{ color: 'var(--b-600)' }}>+{lojas.length}</strong> {lojas.length === 1 ? 'vendedor activo' : 'vendedores activos'} — Moçambique inteiro conectado</div> : null}
      {erro ? <div className="empty"><p>{erro}</p></div> : lojas.length ? <FiltroCartoes classe="baz-grid" rotulo="Pesquisar loja ou localidade" itens={lojas.map((b) => ({ texto: `${b.name} ${b.location || ''}`, no: <CartaoBazar key={b.id} b={b} /> }))} /> : <div className="empty"><h3>Nenhum bazar encontrado</h3><Link className="btn btn-primary" href="/lojas">Ver todas as lojas</Link></div>}
    </div>
  );
}
