import Link from 'next/link';
import Stars from './Stars';
import { estiloDe } from '@/lib/estilos';
import { cld, logoDaLoja, plural, shortLocation } from '@/lib/format';

// Cartão de loja (bazCardHtml + expStoreCardHtml do vanilla, unificados): nome → selo → avaliação → n.º de produtos.
export default function StoreCard({ b }) {
  const logo = logoDaLoja(b);
  const premium = !!b.seller?.isPremium;
  const verified = !!(b.verified || b.seller?.verifiedSeller);
  const rc = b.seller?.ratingCount || 0;
  return (
    <Link href={`/loja/${b.slug || b.id}`} className="nx-loja">
      {logo ? <img loading="lazy" decoding="async" className="nx-av" src={cld(logo, 96)} alt="" width="42" height="42" /> : <span className="nx-av" aria-hidden="true">{(b.name || '?').trim().charAt(0).toUpperCase()}</span>}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{b.name}</div>
        <div className="u-caption">{premium ? 'Premium' : verified ? 'Verificado' : estiloDe(b)?.t || b.category || 'Loja'}{b.location ? ` · ${shortLocation(b.location)}` : ''}</div>
        <div style={{ fontSize: 12 }}><Stars value={b.seller?.rating || 0} /> {rc ? `${Number(b.seller.rating).toFixed(1)} (${rc})` : 'Sem avaliações'} · {plural(b._count?.products ?? 0, 'produto')}</div>
      </div>
    </Link>
  );
}
