'use client';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { Reaccoes } from './CompraProduto';

// Serviços não têm stock nem carrinho: o cliente combina os detalhes na conversa.
export default function PedirServico({ sellerId, produto }) {
  const { user } = useSession();
  return (
    <>
      {sellerId && user?.id !== sellerId && <Link className="btn btn-primary btn-block" href={`/conversas/com/${encodeURIComponent(sellerId)}`}>Pedir orçamento</Link>}
      <Reaccoes produto={produto} />
    </>
  );
}
