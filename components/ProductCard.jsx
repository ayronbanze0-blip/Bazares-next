import Link from 'next/link';
import Stars from './Stars';
import { eServico } from '@/lib/categorias';
import Icone from './Icone';
import CartaoAccoes from './marketplace/CartaoAccoes';
import { mt, timeAgo, shortLocation, cld, logoDaLoja } from '@/lib/format';

const Pin = () => <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>;

function Stock({ stock }) {
  const n = Number(stock) || 0;
  if (n <= 0) return <span className="p-stock p-stock--out">Esgotado</span>;
  if (n <= 3) return <span className="stock-low">{n === 1 ? 'Resta 1' : `Restam ${n}`}</span>;
  return <span className="p-stock">{n} un.</span>;
}

// Cartão do vanilla (_productCardHtml) como componente de servidor: link real (rastreável pelo Google), sem onclick.
// Favoritos e menu ⋮ chegam na fase 4 (precisam de sessão, logo de componente cliente).
export default function ProductCard({ p }) {
  const img = cld(p.images?.[0]?.url, 500);
  const premium = !!p.bazar?.seller?.isPremium;
  const verified = !!(p.bazar?.seller?.verifiedSeller || p.bazar?.verified);
  const old = p.originalPrice || p.oldPrice || p.comparePrice || 0;
  const disc = old > p.price ? Math.round((1 - p.price / old) * 100) : 0;
  const loc = p.location ? shortLocation(p.location) : '';
  const ago = p.createdAt ? timeAgo(p.createdAt) : '';
  const logo = logoDaLoja(p.bazar);
  return (
    <Link href={`/produto/${p.slug || p.id}`} className={`p-card${premium ? ' p-card--premium' : ''}${p.featured ? ' p-card--featured' : ''}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div className="p-img">
        {(disc || p.featured || premium) && (
          <div className="p-badges">
            {disc ? <span className="p-badge p-badge-disc">-{disc}%</span> : null}
            {p.featured ? <span className="p-badge p-badge-feat">Patrocinado</span> : null}
            {premium ? <span className="p-badge p-badge-premium">Produto Premium</span> : null}
          </div>
        )}
        {img ? <img src={img} alt={p.name} loading="lazy" decoding="async" /> : <span className="p-nophoto"><Icone n="camera" s={14} w={2} /> Sem foto</span>}
        <CartaoAccoes p={p} />
      </div>
      <div className="p-body">
        {p.bazar?.name && (
          <div className="p-store">
            {logo && <img src={cld(logo, 48)} alt="" width="16" height="16" style={{ borderRadius: '50%', objectFit: 'cover' }} />}
            <span className="p-store-name"><span className="p-store-t">{p.bazar.name}</span>{verified && <span className="p-verified" title="Loja verificada">✓</span>}</span>
          </div>
        )}
        <div className="p-name">{p.name}</div>
        {p.ratingCount ? <div className="p-rate"><Stars value={p.rating} /> <b>{Number(p.rating || 0).toFixed(1)}</b> <span className="p-rate-n">({p.ratingCount})</span></div> : <div className="p-rate p-rate--none">Sem avaliações</div>}
        {(loc || ago) ? <div className={`p-loc${loc ? '' : ' p-loc--ago'}`}>{loc && <><Pin /><span className="p-loc-t">{loc}</span></>}{ago && <span className="p-ago">{ago}</span>}</div> : <div className="p-loc p-loc--empty" aria-hidden="true" />}
        <div className="p-price-row">
          <div className="p-price-col">{disc ? <span className="p-price-old">{mt(old)}</span> : null}<span className="p-price">{mt(p.price)}</span></div>
          <span className="p-stock-wrap">{eServico(p.category) ? <span className="p-stock">Serviço</span> : <Stock stock={p.stock} />}</span>
        </div>
      </div>
    </Link>
  );
}
