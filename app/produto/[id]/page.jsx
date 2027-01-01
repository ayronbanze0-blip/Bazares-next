import './produto.css';
import TituloTopo from '@/components/TituloTopo';
import { ldJson } from '@/lib/jsonld';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import SeloConfianca from '@/components/mente/SeloConfianca';
import { TrackProduto } from '@/components/AnalyticsEventos';
import AdicionarALista from '@/components/lista/AdicionarALista';
import { request } from '@/lib/api';
import { mt, timeAgo } from '@/lib/format';
import Stars from '@/components/Stars';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import { eServico } from '@/lib/categorias';
import { CompraProduto, FavoritoProduto } from '@/components/produto/CompraProduto';
import PartilharFeed from '@/components/social/PartilharFeed';
import { GaleriaProduto, DescricaoProduto, DenunciarProduto } from '@/components/produto/DetalheCliente';
import ComentariosProduto from '@/components/produto/ComentariosProduto';
import Relacionados, { carregarRelacionados } from '@/components/marketplace/Relacionados';
import Avaliacoes, { carregarAvaliacoes } from '@/components/marketplace/Avaliacoes';
import { BotaoComparar } from '@/components/marketplace/Comparador';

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
  // Ligações antigas de serviços: agora têm página própria.
  if (!p || eServico(p.category)) {
    const api = (process.env.NEXT_PUBLIC_API_URL || 'https://bazare-s.onrender.com').replace(/\/$/, '') + '/api';
    const r = await fetch(`${api}/services/${encodeURIComponent(id)}`, { cache: 'no-store' }).catch(() => null);
    if (r?.ok || p) redirect(`/servicos/${p?.id || id}`);
    notFound();
  }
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
  const svg = { className: 'ico-inline', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const visto = <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>;
  const ESTADOS = { NEW: 'Novo', USED: 'Usado', REFURBISHED: 'Recondicionado' };
  const info = [
    ['loc', 'Local', p.location, <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>],
    ['cond', 'Estado', p.condition && (ESTADOS[String(p.condition).toUpperCase()] || p.condition), <><rect x="8" y="2" width="8" height="4" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /></>],
    ['del', 'Entrega', p.deliveryMethod, <><rect x="1" y="3" width="15" height="13" /><polygon points="16 8 20 8 23 11 23 16 16 16 16 8" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></>],
    ['size', 'Tamanho', p.size, <><path d="M3 3v18h18" /><path d="M3 15l6-6 4 4 8-8" /></>],
    ['color', 'Cor', p.color, visto], ['brand', 'Marca', p.brand, visto], ['time', 'Prazo', p.deliveryTime, visto], ['war', 'Garantia', p.warranty, visto], ['ret', 'Devoluções', p.returnPolicy, visto],
  ].filter((x) => x[2]);
  const bazar = p.bazar?.slug || p.bazar?.id;
  const cartaoLoja = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <AvatarLoja nome={p.bazar?.name || '?'} size={36} foto={p.bazar?.logoUrl || p.bazar?.logo?.url || p.bazar?.avatarUrl || null} />
      <div className="u-flex1">
        <div style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}>{p.bazar?.name}{(p.bazar?.seller?.verifiedSeller || p.bazar?.verified) && <span className="p-verified" title="Vendedor verificado"><svg {...svg}><polyline points="20 6 9 17 4 12" /></svg></span>}</div>
        <div className="u-meta">Ver loja · <SeloConfianca vendedor={p.bazar?.seller || p.seller} /></div>
      </div>
      <span style={{ color: 'var(--t4)' }}>›</span>
    </div>
  );
  return (
    <div id="view" className="pg-body px">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(migalhas) }} />
      <div className="pd-grid" id="pd-grid">
        <GaleriaProduto imagens={imgs} nome={p.name} />
        <div>
          <div className="pd-cat">{cat || ''}{p.createdAt ? ` · Publicado ${timeAgo(p.createdAt)}` : ''}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
            <h1 className="pd-nome" style={{ lineHeight: 1.25, flex: 1, minWidth: 0, maxWidth: 'none', overflowWrap: 'anywhere' }}>{p.name}</h1>
            <FavoritoProduto productId={p.id} inicial={!!p.isFavorite} />
          </div>
          {p.ratingCount ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><Stars value={p.rating} /> <span className="u-caption">{Number(p.rating || 0).toFixed(1)} · {p.ratingCount} avaliações</span></div> : null}
          {p.sales ? <div style={{ fontSize: 12, color: 'var(--b-600)', fontWeight: 600, marginBottom: 12 }}>{p.sales} {p.sales === 1 ? 'venda concluída' : 'vendas concluídas'}</div> : null}
          <div className="pd-price u-mb-10">{p.onSale && p.originalPrice ? <span className="p-price-old" style={{ fontSize: 16, marginRight: 8 }}>{mt(p.originalPrice)}</span> : null}{mt(p.price)}{p.onSale && p.discountPercent ? <span className="badge b-red" style={{ verticalAlign: 'middle' }}> -{p.discountPercent}%</span> : null}</div>
          {p.onSale && Number(p.originalPrice) > Number(p.price) ? <p className="u-caption" style={{ margin: '0 0 10px' }}>Poupa {mt(p.originalPrice - p.price)}</p> : null}
          {p.minOrderQty > 1 ? <p className="u-caption">Quantidade mínima: {p.minOrderQty} unidades</p> : null}
          {p.wholesalePrice > 0 && p.wholesaleMinQty > 1 && p.wholesalePrice < p.price ? <p className="u-caption">Por grosso: {mt(p.wholesalePrice)} cada, a partir de {p.wholesaleMinQty} unidades</p> : null}
          <TituloTopo nome={p.name} />
          <TrackProduto produto={{ id: p.id, slug: p.slug, name: p.name, description: p.description, sellerId: p.sellerId, category: p.category, price: p.price, stock: p.stock, bazarId: p.bazar?.id }} />
          {<CompraProduto produto={{ minOrderQty: p.minOrderQty, wholesalePrice: p.wholesalePrice, wholesaleMinQty: p.wholesaleMinQty, id: p.id, slug: p.slug, name: p.name, price: p.price, stock: p.stock, sellerId: p.sellerId }} />}
          {p.bazar?.name && (bazar ? <Link className="card card-sm card-hover px-loja" href={`/loja/${bazar}`} style={{ display: 'block', marginTop: 14, borderRadius: 'var(--rl)', color: 'inherit', textDecoration: 'none' }}>{cartaoLoja}</Link> : <div className="card card-sm px-loja" style={{ marginTop: 14 }}>{cartaoLoja}</div>)}
          {p.description && <section className="px-sec"><h2>Descrição</h2>
          {<DescricaoProduto texto={p.description} />}
          </section>}
          <section className="px-sec"><h2>Detalhes</h2>
          <div className="pd-info-grid">
            {info.map(([k, rotulo, valor, ico]) => <div key={k} className={`pd-info-item pd-ii--${k}`}><span className="pd-ii-ic"><svg {...svg}>{ico}</svg></span><span className="pd-ii-tx"><small>{rotulo}</small><b>{valor}</b></span></div>)}
            {<div className={`pd-info-item pd-ii--stock ${stock > 0 ? 'is-ok' : 'is-out'}`}>
              <span className="pd-ii-ic"><svg {...svg}>{stock > 0 ? <polyline points="20 6 9 17 4 12" /> : <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>}</svg></span>
              <span className="pd-ii-tx"><small>Disponibilidade</small><b>{stock > 0 ? `${stock} em stock` : 'Esgotado'}{stock > 0 && stock <= 3 && <span className="stock-low" style={{ marginLeft: 4 }}>Últimas unidades</span>}</b></span>
            </div>}
          </div>
          </section>
          <div className="px-mais">
          <DenunciarProduto productId={p.id} sellerId={p.sellerId} />
          <p><BotaoComparar id={p.id} nome={p.name} /></p>
          <AdicionarALista nome={p.name} preco={p.price} />
          </div>
        </div>
      </div>
      <Avaliacoes dados={avs} />
      <ComentariosProduto productId={p.id} sellerId={p.sellerId} />
      <Relacionados dados={rel} />
    </div>
  );
}
