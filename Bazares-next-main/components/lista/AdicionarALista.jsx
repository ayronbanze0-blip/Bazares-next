'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { adicionarALista } from '@/lib/lista';

// "Adicionar à lista de compras" na página de produto (guarda nome e preço no aparelho; a lista fica em /lista).
export default function AdicionarALista({ nome, preco }) {
  const { user } = useSession();
  const [estado, setEstado] = useState('');
  const clicar = () => setEstado(adicionarALista(user?.id, nome, { price: Number(preco) || 0 }));
  return (
    <p>
      <button type="button" className="btn btn-ghost btn-sm" onClick={clicar} disabled={estado === 'ok'}>{estado === 'ok' ? 'Na lista de compras' : 'Adicionar à lista de compras'}</button>
      {estado === 'ok' && <> <Link href="/lista">Ver lista</Link></>}
      {estado === 'cheia' && <span role="alert"> A lista está cheia (80 itens).</span>}
    </p>
  );
}
