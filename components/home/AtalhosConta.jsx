'use client';
import Link from 'next/link';
import { useSession } from '@/lib/session';

// Atalhos só para quem tem sessão; visitantes veem o convite a entrar. Não bloqueia o HTML do servidor.
export default function AtalhosConta() {
  const { pronto, logado, user } = useSession();
  if (!pronto) return null;
  if (!logado) return <p style={{ margin: '0 0 12px' }}><Link className="btn btn-primary" href="/registar">Criar conta</Link> <Link className="btn btn-outline" href="/entrar">Entrar</Link></p>;
  const vend = user?.role === 'SELLER' || user?.role === 'ADMIN';
  return (
    <div className="nx-chips" aria-label="Atalhos">
      <Link href="/encomendas">Encomendas</Link>
      <Link href="/favoritos">Favoritos</Link>
      {vend && <Link href="/dashboard">Painel</Link>}
      {vend && <Link href="/novo-produto">+ Vender</Link>}
      <Link href="/menu">Mais</Link>
    </div>
  );
}
