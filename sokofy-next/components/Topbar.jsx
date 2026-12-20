'use client';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { useCarrinho } from '@/lib/carrinho';

const Ico = ({ d }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

// Versão inicial: logótipo, pesquisa e conta. Lua, sino e carrinho chegam nas fases seguintes (regras em IDENTIDADE-SOKOFY.md).
export default function Topbar() {
  const { logado, pronto } = useSession();
  const { qtd } = useCarrinho();
  return (
    <header className="nx-top">
      <Link href="/" className="nx-logo" aria-label="Sokofy — início"><img src="/icons/brand/sokofy-wordmark.png" alt="Sokofy" height="28" /></Link>
      <nav className="nx-act" aria-label="Principal">
        <Link href="/pesquisa" aria-label="Pesquisar"><Ico d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3" /></Link>
        <Link href="/carrinho" aria-label={qtd ? `Carrinho, ${qtd} ${qtd === 1 ? 'item' : 'itens'}` : 'Carrinho'} style={{ position: 'relative' }}><Ico d="M6 6h15l-1.5 9h-12zM6 6L5 3H2M9 20a1 1 0 100-2 1 1 0 000 2zM18 20a1 1 0 100-2 1 1 0 000 2z" />{qtd > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, background: '#FFA101', color: '#fff', fontSize: 10, fontWeight: 700, display: 'grid', placeItems: 'center', padding: '0 3px' }}>{qtd > 99 ? '99+' : qtd}</span>}</Link>
        {pronto && logado && <Link href="/notificacoes" aria-label="Notificações"><Ico d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" /></Link>}
        {pronto && logado && <Link href="/conversas" aria-label="Mensagens"><Ico d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></Link>}
        <Link href="/menu" aria-label="Menu"><Ico d="M4 6h16M4 12h16M4 18h16" /></Link>
        {pronto && <Link href={logado ? '/perfil' : '/entrar'} aria-label={logado ? 'Perfil' : 'Entrar'}><Ico d="M20 21a8 8 0 10-16 0M12 11a4 4 0 100-8 4 4 0 000 8z" /></Link>}
      </nav>
    </header>
  );
}
