import '@/app/styles/vanilla/pages/produto__id.css';
import { ldJson } from '@/lib/jsonld';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import SeloConfianca from '@/components/mente/SeloConfianca';
import AddToCart from '@/components/AddToCart';
import PartilharFeed from '@/components/social/PartilharFeed';
import { TrackProduto } from '@/components/AnalyticsEventos';
import AdicionarALista from '@/components/lista/AdicionarALista';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import Relacionados, { carregarRelacionados } from '@/components/marketplace/Relacionados';
import Avaliacoes, { carregarAvaliacoes } from '@/components/marketplace/Avaliacoes';
import { BotaoComparar } from '@/components/marketplace/Comparador';

const mt = (n) => Number(n || 0).toLocaleString('pt-PT') + ' MT';
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://bazares.pages.dev';

// Renderizado no servidor: o Google e o WhatsApp recebem título, imagem e preço no HTML (o motivo da migração).
async function load(id) {
  try { const r = await request('GET', `/products/${encodeURIComponent(id)}`, { next: { revalidate: 60 } }); return r?.data?.product || r?.data || null; }
  catch (e) { if (e?.status === 404) return null; throw e; }
}

export async function generateMetadata({ params }) {
  const p = await load((await params).id);
  if (!p) return { title: 'Produto não encontrado', robots: { index: false } };
  const desc = (p.description || `${p.name} à venda na Sokofy por ${mt(p.price)}.`).replace(/\s+/g, ' ').slice(0, 160);
  const img = p.images?.[0]?.url;
  return { title: p.name, description: desc, alternates: { canonical: `/produto/${p.slug || p.id}` }, openGraph: { title: p.name, description: desc, type: 'website', url: `/produto/${p.slug || p.id}`, ...(img ? { images: [{ url: img, alt: p.name }] } : {}) }, twitter: { card: 'summary_large_image', title: p.name, description: desc, ...(img ? { images: [img] } : {}) } };
}

export default async function Page({ params }) {
  const { id } = await params;
  const p = await load(id);
  if (!p) notFound();
  const imgs = p.images || [];
  const cat = typeof p.category === 'object' && p.category ? p.category.name : p.category;
  const [avs, rel] = await Promise.all([carregarAvaliacoes(p.id), carregarRelacionados(p.id)]);
  const stock = Number(p.stock);
  const slug = p.slug || p.id;
  const loja = p.bazar?.name ? { '@type': 'Organization', name: p.bazar.name, url: `${SITE}/loja/${p.bazar.slug || p.bazar.id}` } : undefined;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, image: imgs.map((i) => i.url), url: `${SITE}/produto/${slug}`, sku: p.id, ...(cat ? { category: cat } : {}),
    offers: { '@type': 'Offer', priceCurrency: 'MZN', price: p.price, url: `${SITE}/produto/${slug}`, availability: stock > 0 || Number.isNaN(stock) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', ...(loja ? { seller: loja } : {}) },
    ...(avs?.summary?.count ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(avs.summary.average).toFixed(1), reviewCount: avs.summary.count } } : {}),
  };
  const migalhas = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Início', item: SITE }, ...(cat ? [{ '@type': 'ListItem', position: 2, name: cat, item: `${SITE}/produtos?categoria=${encodeURIComponent(String(cat).toLowerCase())}` }] : []), { '@type': 'ListItem', position: cat ? 3 : 2, name: p.name, item: `${SITE}/produto/${slug}` }] };
  return (
    <div className="nx-wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(migalhas) }} />
      <div className="nx-pd">
        <div>
          {imgs[0]?.url && <img src={cld(imgs[0].url, 800)} alt={p.name} fetchPriority="high" decoding="async" />}
          {imgs.length > 1 && <div className="nx-thumbs">{imgs.slice(1, 8).map((i, k) => <img key={k} src={i.url} alt={`${p.name} — foto ${k + 2}`} loading="lazy" />)}</div>}
        </div>
        <div>
          {cat && <p className="u-caption">{cat}</p>}
          <h1 style={{ fontSize: 'clamp(22px,4vw,30px)' }}>{p.name}</h1>
          <p className="nx-price">{p.onSale && p.originalPrice ? <span className="nx-old">{mt(p.originalPrice)}</span> : null}{mt(p.price)}</p>
          {p.bazar?.name && <p>Loja: <b>{p.bazar.slug || p.bazar.id ? <Link href={`/loja/${p.bazar.slug || p.bazar.id}`}>{p.bazar.name}</Link> : p.bazar.name}</b> · <SeloConfianca vendedor={p.bazar?.seller || p.seller} /></p>}
          {stock > 0 && stock <= 5 && <p className="stock-low" role="status">{stock === 1 ? 'Resta apenas 1 unidade' : `Restam apenas ${stock} unidades`}</p>}
          {stock <= 0 && <p className="p-stock p-stock--out">Esgotado</p>}
          <TrackProduto produto={{ id: p.id, slug: p.slug, name: p.name, description: p.description, sellerId: p.sellerId, category: p.category, price: p.price, stock: p.stock, bazarId: p.bazar?.id }} />
          <AddToCart productId={p.id} stock={p.stock} />
          <div><PartilharFeed tipo="PRODUCT" id={p.id} slug={p.slug} titulo={p.name} engajamento /></div>
          <p><BotaoComparar id={p.id} nome={p.name} /></p>
          <AdicionarALista nome={p.name} preco={p.price} />
          {p.description && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{p.description}</p>}
        </div>
      </div>
      <Avaliacoes dados={avs} />
      <Relacionados dados={rel} />
    </div>
  );
}
