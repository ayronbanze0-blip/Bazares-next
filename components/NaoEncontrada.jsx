'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icone from '@/components/Icone';

// 404 = 404.html do www (ronda 208c): glifo 404, título, pesquisa (Enter vai para /pesquisa), Ir para o início / Voltar atrás e ligações úteis.
export default function NaoEncontrada() {
  const router = useRouter();
  return (
    <div className="nf-wrap">
      <svg className="nf-basket" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
      <div className="nf-glyph">404</div>
      <div className="nf-title" role="heading" aria-level="1">Página não encontrada</div>
      <p className="nf-sub">A ligação pode estar incorreta ou desatualizada, ou a página pode ter sido removida. Ajudamos a encontrar o que procura.</p>
      <div className="nf-search">
        <span className="si"><Icone n="search" s={16} w={2} /></span>
        <input id="nf-q" aria-label="Pesquisar" placeholder="Pesquisar produtos, bazares e pessoas..." autoComplete="off" onKeyDown={(e) => { const v = e.currentTarget.value.trim(); if (e.key === 'Enter' && v) router.push(`/pesquisa?q=${encodeURIComponent(v)}`); }} />
      </div>
      <div className="nf-actions">
        <Link className="btn btn-primary btn-sm" href="/"><Icone n="home" s={15} w={2} /> Ir para o início</Link>
        <button className="btn btn-soft btn-sm" onClick={() => (window.history.length > 1 ? window.history.back() : router.push('/'))}><Icone n="arrowLeft" s={15} w={2} /> Voltar atrás</button>
      </div>
      <div className="nf-links"><Link href="/produtos">Produtos</Link><Link href="/lojas">Bazares</Link><Link href="/suporte">Suporte</Link><Link href="/categorias">Categorias</Link></div>
    </div>
  );
}
