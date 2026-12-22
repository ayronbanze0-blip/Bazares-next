import '@/app/styles/vanilla/pages/loja__slug.css';
import { ldJson } from '@/lib/jsonld';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import Stars from '@/components/Stars';
import CompletudeLoja from '@/components/mente/CompletudeLoja';
import ContactoWhatsapp from '@/components/marketplace/ContactoWhatsapp';
import { SeguirLoja, RecomendarVendedor } from '@/components/marketplace/SocialLoja';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld, logoDaLoja, plural, shortLocation } from '@/lib/format';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://bazares.pages.dev';

async function load(slug) {
  try { const r = await request('GET', `/bazars/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } }); return r?.data?.bazar || null; }
  catch (e) { if (e?.status === 404) return null; throw e; }
}

export async function generateMetadata({ params }) {
  const b = await load((await params).slug);
  if (!b) return { title: 'Loja não encontrada', robots: { index: false } };
  const desc = (b.description || `${b.name} na Sokofy${b.location ? ` — ${shortLocation(b.location)}` : ''}. Compre com pagamento seguro.`).replace(/\s+/g, ' ').slice(0, 160);
  const img = b.coverUrl || logoDaLoja(b);
  return { title: b.name, description: desc, alternates: { canonical: `/loja/${b.slug || b.id}` }, openGraph: { title: b.name, description: desc, type: 'website', ...(img ? { images: [img] } : {}) }, twitter: { card: 'summary_large_image' } };
}

export default async function Loja({ params }) {
  const b = await load((await params).slug);
  if (!b) notFound();
  const s = b.seller || {};
  const logo = logoDaLoja(b);
  const produtos = (b.products || []).map((p) => ({ ...p, bazar: { ...b, products: undefined, seller: s } }));
  const ld = { '@context': 'https://schema.org', '@type': 'Store', name: b.name, url: `${SITE}/loja/${b.slug || b.id}`, ...(logo ? { image: logo } : {}), ...(b.description ? { description: b.description } : {}), ...(s.ratingCount ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: s.rating, reviewCount: s.ratingCount } } : {}) };
  return (
    <div className="pg-loja nx-wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <div className="nx-capa" style={b.coverUrl ? { backgroundImage: `url('${cld(b.coverUrl, 1200).replace(/'/g, '%27')}')` } : undefined} />
      <div className="nx-loja" style={{ marginBottom: 14 }}>
        {logo ? <img loading="lazy" decoding="async" className="nx-av" src={cld(logo, 96)} alt="" width="42" height="42" /> : <span className="nx-av" aria-hidden="true">{(b.name || '?').charAt(0).toUpperCase()}</span>}
        <div style={{ minWidth: 0 }}>
          <h1 className="nx-h" style={{ fontSize: 20 }}>{b.name}{s.verifiedSeller ? ' ✓' : ''}</h1>
          <div className="u-caption">{b.category || ''}{b.location ? ` · ${shortLocation(b.location)}` : ''}</div>
          <div style={{ fontSize: 12 }}><Stars value={s.rating || 0} /> {s.ratingCount ? `${Number(s.rating).toFixed(1)} (${s.ratingCount})` : 'Sem avaliações'} · {plural(produtos.length, 'produto')}</div>
        </div>
      </div>
      <CompletudeLoja bazar={b} />
      <SeguirLoja bazarId={b.id} slug={b.slug} donoId={s.id || b.sellerId} seguidores={b.followerCount || 0} />
      <p><RecomendarVendedor vendedorId={s.id || b.sellerId} positivos={s.thumbsUp} negativos={s.thumbsDown} /></p>
      {(s.id || b.sellerId) && <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><Link className="btn btn-outline" href={`/conversas/com/${s.id || b.sellerId}`}>Enviar mensagem</Link><ContactoWhatsapp bazarId={b.id} telefone={b.phone} donoId={s.id || b.sellerId} premium={!!s.isPremium} /></p>}
      {b.description && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{b.description}</p>}
      <h2 className="nx-sec">Produtos</h2>
      {produtos.length ? <div className="p-grid">{produtos.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <div className="nx-empty"><h3>Ainda sem produtos</h3><p>Esta loja ainda não publicou produtos. Volte em breve.</p></div>}
      
    </div>
  );
}
