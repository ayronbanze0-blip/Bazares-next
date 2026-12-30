import Link from 'next/link';
import { ldJson } from '@/lib/jsonld';
import { notFound } from 'next/navigation';
import GrelhaLoja from '@/components/marketplace/GrelhaLoja';
import LojaPerfil from '@/components/marketplace/LojaPerfil';
import Icone from '@/components/Icone';
import './vanilla.css';
import { request } from '@/lib/api';
import { logoDaLoja, shortLocation } from '@/lib/format';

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
  // A grelha vem do servidor (SEO); o cabeçalho, seguir, separadores e acções estão em LojaPerfil (precisam de sessão).
  const { products: _p, ...bazar } = b;
  return (
    <div className="pg-loja">
      <div id="view" className="pg-body hm">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <LojaPerfil bazar={{ ...bazar, productCount: produtos.length }}>
          {produtos.length
            ? <GrelhaLoja produtos={produtos} />
            : <div className="empty"><div className="empty-ico"><Icone n="box" s={26} w={1.6} /></div><h3>Ainda sem produtos</h3><p>Esta loja ainda não publicou produtos. Volte em breve.</p><Link className="btn btn-primary" href="/lojas">Ver outras lojas</Link></div>}
        </LojaPerfil>
      </div>
    </div>
  );
}
