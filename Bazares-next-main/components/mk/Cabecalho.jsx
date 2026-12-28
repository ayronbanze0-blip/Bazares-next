'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icone from '@/components/Icone';
import { abrirMenuPagina } from '@/lib/menu-pagina';

const n99 = (n) => (n > 99 ? '99+' : String(n));

// Cabeçalho do mockup: voltar · título · sino · carrinho · ⋮ (no perfil, a roda das definições).
export default function Cabecalho({ titulo, caminho, notif, carrinho }) {
  const router = useRouter();
  // No Painel, como no Facebook: só voltar e o título ao centro.
  const painel = caminho === '/ecossistema/painel';
  return (
    <header id="topbar" className={`mk-top${painel ? ' mk-top--centro' : ''}`}>
      <button type="button" className="mk-top-btn" aria-label="Voltar" onClick={() => (history.length > 1 ? router.back() : router.push('/'))}><Icone n="arrowLeft" s={20} w={2.2} /></button>
      <h1>{titulo}</h1>
      {painel ? <span className="mk-top-btn" aria-hidden="true" /> : <>
        <Link href="/notificacoes" className="mk-top-btn" aria-label="Notificações"><Icone n="bell" s={20} w={2} />{notif > 0 && <i className="mk-badge">{n99(notif)}</i>}</Link>
        <Link href="/carrinho" className="mk-top-btn" aria-label="Carrinho"><Icone n="cart" s={20} w={2} />{carrinho > 0 && <i className="mk-badge">{n99(carrinho)}</i>}</Link>
        {caminho === '/perfil'
          ? <Link href="/definicoes" className="mk-top-btn" aria-label="Configurações"><Icone n="settings" s={20} w={2} /></Link>
          : <button type="button" className="mk-top-btn" aria-label="Mais opções" onClick={abrirMenuPagina}><Icone n="more" s={20} style={{ transform: 'rotate(90deg)' }} /></button>}
      </>}
    </header>
  );
}
