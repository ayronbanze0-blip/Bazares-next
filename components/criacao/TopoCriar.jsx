import Link from 'next/link';
import Icone from '@/components/Icone';

const TIPOS = [['post', '/anuncios/novo', 'megaphone', 'Post'], ['produto', '/novo-produto', 'box', 'Produto'], ['historia', '/historias/nova', 'camera', 'História'], ['reel', '/reels/novo', 'video', 'Reel']];

// Cabeçalho comum do Centro de Criação: título e troca rápida entre os quatro formatos.
export default function TopoCriar({ tipo, titulo, texto }) {
  return (
    <header className="sk-topo">
      <Link className="sk-rasc" href="/rascunhos"><Icone n="folder" s={14} w={2} />Rascunhos</Link>
      <h1>{titulo}</h1>
      <p>{texto}</p>
      <nav aria-label="O que quer criar">{TIPOS.map(([k, href, ico, t]) => <Link key={k} href={href} aria-current={k === tipo ? 'page' : undefined}><Icone n={ico} s={18} w={2} />{t}</Link>)}</nav>
    </header>
  );
}

export const BotaoPrevia = () => <label className="sk-pv-btn"><input type="checkbox" className="sr-only" /><Icone n="eye" s={16} w={2} />Pré-visualizar</label>;
