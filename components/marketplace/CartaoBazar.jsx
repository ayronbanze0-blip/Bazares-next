'use client';
import FolhaAccoes from '@/components/FolhaAccoes';
import Link from 'next/link';
import Stars from '@/components/Stars';
import { estiloDe, ofertaDe } from '@/lib/estilos';
import AvatarLoja from './AvatarLoja';
import { logoDaLoja, plural } from '@/lib/format';

// bazCardHtml do vanilla (cartão compacto de loja: avatar 34, selo Premium/Verificado, avaliação e n.º de produtos).
export default function CartaoBazar({ b }) {
  const premium = !!b.seller?.isPremium, verificada = !!(b.verified || b.seller?.verifiedSeller), rc = b.seller?.ratingCount || 0;
  return (
    <div>
    <Link href={`/loja/${b.slug || b.id}`} className={`baz-card baz-card--compact card-hover anim-item${premium ? ' baz-card--premium' : ''}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div className={`baz-head${premium ? ' baz-head--premium' : ''}`}>
        <AvatarLoja nome={b.name} size={34} foto={logoDaLoja(b)} verificada={verificada} />
        <div className="baz-head-t">
          <div className="baz-name">{b.name}</div>
          {premium ? <span className="baz-seal baz-seal--premium"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg> Premium</span> : verificada ? <span className="baz-seal">Verificado</span> : null}
        </div>
      </div>
      <div className="baz-body"><div className="baz-footer"><div className="baz-rate"><Stars value={b.seller?.rating || 0} /> <span>{rc ? `${Number(b.seller.rating).toFixed(1)} (${rc})` : 'Sem avaliações'}</span></div><span className="baz-count">{ofertaDe(b) === 'produtos' ? plural(b._count?.products ?? 0, 'produto') : estiloDe(b).t}</span></div></div>
    </Link>
    <FolhaAccoes titulo={b.name} sub={verificada ? 'Loja verificada' : undefined} href={`/loja/${b.slug || b.id}`} abrir="Visitar loja">{b.description && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{b.description}</p>}</FolhaAccoes>
    </div>
  );
}
