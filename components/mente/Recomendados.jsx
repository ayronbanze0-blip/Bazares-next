'use client';
import { useEffect, useState } from 'react';
import Mente from '@/lib/mente';
import ProductCard from '@/components/ProductCard';

// "Recomendados para si": o servidor entrega a lista; no telemóvel a Mente reordena-a pelo que a pessoa tem visto e pesquisado
// (aprendido só no telemóvel), sem repetir muitos produtos seguidos da mesma loja e dando espaço a vendedores novos.
export default function Recomendados({ produtos }) {
  const [lista, setLista] = useState(produtos);
  useEffect(() => {
    try { const o = Mente.recomendar(produtos, { diversificar: 2 }).map((x) => x.item); if (o.length === produtos.length) setLista(o); } catch { /* fica a ordem do servidor */ }
  }, [produtos]);
  return <div className="p-grid">{lista.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
