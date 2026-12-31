import { request } from '@/lib/api';
import { CATS, slugCat } from '@/lib/categorias';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://bazares.pages.dev').replace(/\/$/, '');
export const revalidate = 3600;

// Sitemap dinâmico: páginas fixas, categorias, lojas e produtos (até 5 páginas de 100). Falha de rede não parte o build.
export default async function sitemap() {
  const fixas = ['', '/produtos', '/categorias', '/lojas', '/ranking', '/comunidades', '/feed', '/explorar', '/termos', '/privacidade', '/reembolsos', '/suporte'].map((p) => ({ url: SITE + p, changeFrequency: 'daily', priority: p === '' ? 1 : 0.7 }));
  const cats = CATS.map((c) => ({ url: `${SITE}/produtos?categoria=${slugCat(c.l)}`, changeFrequency: 'daily', priority: 0.6 }));
  let lojas = [], produtos = [];
  try { lojas = ((await request('GET', '/bazars', { params: { limit: 100 }, next: { revalidate: 3600 } }))?.data?.bazars || []).map((b) => ({ url: `${SITE}/loja/${b.slug || b.id}`, changeFrequency: 'weekly', priority: 0.6 })); } catch {}
  try {
    for (let page = 1; page <= 5; page++) {
      const r = await request('GET', '/products', { params: { limit: 100, page, sort: 'new' }, next: { revalidate: 3600 } });
      const l = r?.data?.products || [];
      produtos.push(...l.map((p) => ({ url: `${SITE}/produto/${p.slug || p.id}`, lastModified: p.updatedAt || p.createdAt, changeFrequency: 'weekly', priority: 0.8 })));
      if (page >= (r?.data?.meta?.pages || 1)) break;
    }
  } catch {}
  return [...fixas, ...cats, ...lojas, ...produtos];
}
