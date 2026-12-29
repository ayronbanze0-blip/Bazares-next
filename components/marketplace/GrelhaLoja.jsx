'use client';
// Pesquisa e ordenação dos produtos já carregados da loja; a grelha continua a sair do servidor (SEO).
import { useState } from 'react';
import ProductCard from '@/components/ProductCard';

const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ORDENS = {
  loja: ['Ordem original', null],
  barato: ['Preço: menor primeiro', (a, b) => a.price - b.price],
  caro: ['Preço: maior primeiro', (a, b) => b.price - a.price],
  recente: ['Mais recentes', (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)],
};

export default function GrelhaLoja({ produtos, onde = 'nesta loja' }) {
  const [q, setQ] = useState(''), [ordem, setOrdem] = useState('loja'), [promo, setPromo] = useState(false);
  const filtrados = produtos.filter((p) => simples(p.title || p.name).includes(simples(q.trim())) && (!promo || p.onSale));
  const lista = ORDENS[ordem][1] ? [...filtrados].sort(ORDENS[ordem][1]) : filtrados;
  return (<>
    {produtos.length > 4 && (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Pesquisar ${onde}`} aria-label={`Pesquisar ${onde}`} style={{ flex: '1 1 100%' }} />
        <select className="input" value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar produtos" style={{ flex: '1 1 160px' }}>
          {Object.entries(ORDENS).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}
        </select>
        {produtos.some((p) => p.onSale) && <button type="button" className={`btn ${promo ? '' : 'btn-outline'}`} aria-pressed={promo} onClick={() => setPromo(!promo)}>Em promoção</button>}
      </div>
    )}
    <p className="u-caption" role="status">{lista.length ? `${lista.length} de ${produtos.length} produtos` : 'Nenhum produto corresponde à pesquisa.'}</p>
    <div className="p-grid bz-store-products">{lista.map((p) => <ProductCard key={p.id} p={p} />)}</div>
  </>);
}
