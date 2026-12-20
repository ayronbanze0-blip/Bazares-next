import { ldJson } from '@/lib/jsonld';
import Link from 'next/link';
import Recomendados from '@/components/mente/Recomendados';
import ProductCard from '@/components/ProductCard';
import StoreCard from '@/components/StoreCard';
import Landing from '@/components/home/Landing';
import HomeSwitch from '@/components/home/HomeSwitch';
import { request } from '@/lib/api';

export const metadata = {
  title: { absolute: 'Sokofy — O marketplace moçambicano' },
  description: 'Compra e vende em Moçambique com lojas verificadas e pagamento seguro por M-Pesa, e-Mola e Mkesh.',
  alternates: { canonical: '/' },
};
export const revalidate = 60;

const tenta = async (path, params) => { try { return (await request('GET', path, { params, next: { revalidate: 60 } }))?.data || {}; } catch { return {}; } };

function Secao({ titulo, href, children }) {
  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <h2 className="nx-sec">{titulo}</h2>
        {href && <Link href={href} style={{ fontSize: 13 }}>Ver tudo</Link>}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  const [rec, nov, top, lojas] = await Promise.all([
    tenta('/products', { limit: 12, sort: 'recommended' }),
    tenta('/products', { limit: 12, sort: 'new' }),
    tenta('/products', { limit: 8, sort: 'sales' }),
    tenta('/bazars', { limit: 6 }),
  ]);
  const recomendados = rec.products?.length ? rec.products : [];
  const novos = nov.products || [];
  const vendidos = top.products || [];
  const bazares = lojas.bazars || [];
  const ld = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sokofy', url: process.env.NEXT_PUBLIC_SITE_URL || 'https://bazares.pages.dev', potentialAction: { '@type': 'SearchAction', target: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://bazares.pages.dev'}/pesquisa?q={q}`, 'query-input': 'required name=q' } };

  // Visitante: landing do vanilla. Com sessão: home da conta (HomeSwitch troca no cliente). As listas são renderizadas aqui, no servidor.
  const secoes = (
    <>
      {recomendados.length > 0 && <Secao titulo="Recomendados para si" href="/produtos"><Recomendados produtos={recomendados} /></Secao>}
      {vendidos.length > 0 && <Secao titulo="Mais vendidos" href="/produtos?ordem=sales"><div className="p-grid">{vendidos.map((p) => <ProductCard key={p.id} p={p} />)}</div></Secao>}
      {novos.length > 0 && <Secao titulo="Novidades" href="/produtos?ordem=new"><div className="p-grid">{novos.map((p) => <ProductCard key={p.id} p={p} />)}</div></Secao>}
      {bazares.length > 0 && <Secao titulo="Lojas em destaque" href="/lojas"><div className="nx-lojas">{bazares.map((b) => <StoreCard key={b.id} b={b} />)}</div></Secao>}
      {!recomendados.length && !novos.length && !vendidos.length && <div className="nx-empty"><h3>Sem ligação ao servidor</h3><p>Tente novamente daqui a pouco.</p><Link className="btn btn-primary" href="/produtos">Ver produtos</Link></div>}
    </>
  );
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <HomeSwitch landing={<Landing produtos={novos.length ? novos.slice(0, 8) : recomendados.slice(0, 8)} />} secoes={secoes} />
    </>
  );
}
