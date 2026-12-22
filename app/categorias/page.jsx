import '@/app/styles/vanilla/pages/categorias.css';
import Link from 'next/link';
import { CATS, slugCat } from '@/lib/categorias';

export const metadata = {
  title: 'Categorias',
  description: 'Explore produtos por categoria na Sokofy: telemóveis, electrónicos, moda, casa, automóveis, imóveis, serviços e mais em Moçambique.',
  alternates: { canonical: '/categorias' },
};

export default function Categorias() {
  return (
    <div className="nx-wrap hm">
      <h1 className="nx-h">Categorias</h1>
      <p className="nx-sub">Encontre exactamente o que procura, organizado por categoria.</p>
      <div className="cat-tile-grid">
        {CATS.map((c, i) => {
          const cor = c.color || '#0094E0';
          return (
            <Link key={c.l} href={`/produtos?categoria=${slugCat(c.l)}`} className="cat-tile">
              <span className="ci" style={{ background: cor + '22', color: cor }} dangerouslySetInnerHTML={{ __html: c.ico }} />
              <span className="cl">{c.l}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
