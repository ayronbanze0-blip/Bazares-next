'use client';
// Peças visuais do mockup, partilhadas pelas páginas: pílulas do topo, cabeçalho da página, chips e linhas de menu.
import { useSession } from '@/lib/session';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

export const Tela = ({ children, className = '' }) => <div className={`mk ${className}`}>{children}</div>;

// itens: [chave, texto, href?]. Com href é ligação; sem href é separador da própria página.
export function Pilulas({ itens, valor, mudar }) {
  const feat = useFeatures();
  return (
    <nav className="mk-pilulas" aria-label="Secções">
      {itens.filter(([, , href]) => !href || rotaVisivel(feat, href.split('?')[0])).map(([k, t, href]) => (href
        ? <Link key={k} href={href} className="mk-pilula">{t}</Link>
        : <button key={k} type="button" className="mk-pilula" aria-pressed={valor === k} onClick={() => mudar?.(k)}>{t}</button>))}
    </nav>
  );
}

// Com sessão o nome já está no cabeçalho: aqui fica só para leitores de ecrã.
export function Titulo({ icone, titulo, frase }) {
  const { logado } = useSession();
  return (
    <div className="mk-titulo">
      <span className="mk-ico"><Icone n={icone} s={24} w={2} /></span>
      <h2 className={logado ? 'sr-only' : undefined}>{titulo}</h2>
      <p>{frase}</p>
    </div>
  );
}

export const Chips = ({ opcoes, valor, mudar, rotulo }) => (
  <div className="mk-chips" role="group" aria-label={rotulo}>
    {opcoes.map(([k, t]) => <button key={k} type="button" aria-pressed={valor === k} onClick={() => mudar(k)}>{t}</button>)}
  </div>
);

export const Procura = ({ valor, mudar, texto }) => (
  <label className="mk-procura"><Icone n="search" s={17} w={2} /><input type="search" value={valor} onChange={(e) => mudar(e.target.value)} placeholder={texto} aria-label={texto} /></label>
);

export function Linha({ icone, texto, valor, href, onClick }) {
  const dentro = <><Icone n={icone} s={18} w={2} /><span>{texto}</span>{valor && <em>{valor}</em>}<Icone n="chevronRight" s={15} w={2.2} /></>;
  return href ? <Link href={href} className="mk-linha">{dentro}</Link> : <button type="button" className="mk-linha" onClick={onClick}>{dentro}</button>;
}

export const Cabeca = ({ titulo, href, ver = 'Ver todas', onClick }) => (
  <div className="mk-cabeca">
    <h3>{titulo}</h3>
    {href ? <Link href={href}>{ver} <Icone n="arrowRight" s={14} w={2.2} /></Link> : onClick ? <button type="button" onClick={onClick}>{ver} <Icone n="arrowRight" s={14} w={2.2} /></button> : null}
  </div>
);

// Pesquisa por palavras-chave para os chips de tema (o servidor não tem subcategorias).
export const semAcentos = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const temPalavra = (texto, lista) => new RegExp(`\\b(${lista})`).test(semAcentos(texto));
