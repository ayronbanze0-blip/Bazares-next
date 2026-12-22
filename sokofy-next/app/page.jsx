import '@/app/styles/vanilla/pages/root.css';
import { ldJson } from '@/lib/jsonld';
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

  // Visitante: landing do vanilla. Com sessão: home da conta (HomeSwitch troca no cliente; as listas dela carregam no cliente, como no vanilla).
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <HomeSwitch landing={<Landing produtos={novos.length ? novos.slice(0, 8) : recomendados.slice(0, 8)} />} />
    </>
  );
}
