import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import Pager from '@/components/Pager';
import { request } from '@/lib/api';
import PesquisaSugestoes from '@/components/marketplace/PesquisaSugestoes';
import { CATS, catPorSlug, slugCat } from '@/lib/categorias';

const ORDENS = [['new', 'Recentes'], ['price-asc', 'Menor preço'], ['price-desc', 'Maior preço'], ['rating', 'Mais avaliados'], ['sales', 'Mais vendidos']];
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const cat = catPorSlug(pick(sp.categoria));
  const q = pick(sp.q);
  const filtrado = !!(q || pick(sp.stock) || pick(sp.aval) || pick(sp.verif) || pick(sp.local) || pick(sp.min) || pick(sp.max));
  const pg = Number(pick(sp.pagina)) || 1;
  const nome = cat ? cat.l : q ? `“${q}”` : 'Todos os produtos';
  const canon = cat ? `/produtos?categoria=${slugCat(cat.l)}${pg > 1 ? `&pagina=${pg}` : ''}` : '/produtos';
  return {
    title: pg > 1 ? `${nome} — página ${pg}` : nome,
    description: cat ? `Compre ${cat.l.toLowerCase()} em Moçambique na Sokofy, com lojas verificadas e pagamento seguro.` : 'Todos os produtos à venda na Sokofy, o marketplace moçambicano.',
    alternates: { canonical: filtrado ? undefined : canon },
    robots: filtrado ? { index: false, follow: true } : undefined, // páginas de pesquisa livre não entram no Google
  };
}

export default async function Produtos({ searchParams }) {
  const sp = await searchParams;
  const q = pick(sp.q), ordem = pick(sp.ordem) || 'new', min = pick(sp.min), max = pick(sp.max);
  const stock = pick(sp.stock) === '1' ? '1' : '', aval = ['3', '4'].includes(pick(sp.aval)) ? pick(sp.aval) : '', verif = pick(sp.verif) === '1' ? '1' : '', local = pick(sp.local).trim().slice(0, 60);
  const pagina = Math.max(1, Number(pick(sp.pagina)) || 1);
  const cat = catPorSlug(pick(sp.categoria));
  const ia = pick(sp.ia) === '1' && !!q; // pesquisa inteligente: a IA interpreta categoria e preço, por isso os filtros manuais não se aplicam

  let produtos = [], meta = {}, erro = null;
  try {
    const r = ia ? await request('GET', '/search/smart', { params: { q, page: pagina, limit: 24 } }) : await request('GET', '/products', { params: { q, category: cat?.l, sort: ordem, page: pagina, limit: 24, minPrice: min, maxPrice: max, inStock: stock, minRating: aval, verified: verif, location: local }, next: { revalidate: 60 } });
    produtos = r?.data?.products || []; meta = r?.data?.meta || {};
  } catch (e) { erro = e?.message || 'Não foi possível carregar os produtos.'; }

  const base = { q, ia: ia ? '1' : '', categoria: cat ? slugCat(cat.l) : '', ordem: ordem !== 'new' ? ordem : '', min, max, stock, aval, verif, local };
  const chip = (c) => { const p = new URLSearchParams(Object.entries({ ...base, categoria: c ? slugCat(c.l) : '' }).filter(([, v]) => v)).toString(); return `/produtos${p ? '?' + p : ''}`; };

  const limpar = cat ? `/produtos?categoria=${slugCat(cat.l)}` : '/produtos';
  return (
    <div className="nx-wrap">
      <h1 className="nx-h">{cat ? cat.l : q ? `Resultados para “${q}”` : 'Produtos'}</h1>
      <p className="nx-sub">{meta.total != null ? `${meta.total} ${meta.total === 1 ? 'produto' : 'produtos'}` : ' '}</p>

      <div className="nx-chips" role="list">
        <Link href={chip(null)} aria-current={!cat}>Todos</Link>
        {CATS.map((c) => <Link key={c.l} href={chip(c)} aria-current={cat?.l === c.l}>{c.l}</Link>)}
      </div>

      {/* Formulário GET: funciona sem JavaScript e deixa o URL partilhável */}
      <form className="nx-filtros" action="/produtos" method="get">
        {cat && <input type="hidden" name="categoria" value={slugCat(cat.l)} />}
        <PesquisaSugestoes defaultValue={q} placeholder="Pesquisar produtos" />
        <label><input type="checkbox" name="ia" value="1" defaultChecked={ia} /> Pesquisa inteligente (IA)</label>
        <select name="ordem" defaultValue={ordem} aria-label="Ordenar">{ORDENS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <input type="number" inputMode="numeric" name="min" defaultValue={min} placeholder="Preço mín." aria-label="Preço mínimo" />
        <input type="number" inputMode="numeric" name="max" defaultValue={max} placeholder="Preço máx." aria-label="Preço máximo" />
        <details className="nx-avanc" open={!!(stock || aval || verif || local)}>
          <summary>Mais filtros</summary>
          <div>
            <input type="text" name="local" defaultValue={local} placeholder="Localização (ex.: Maputo)" aria-label="Localização" maxLength={60} />
            <select name="aval" defaultValue={aval} aria-label="Avaliação mínima"><option value="">Qualquer avaliação</option><option value="4">4 estrelas ou mais</option><option value="3">3 estrelas ou mais</option></select>
            <label><input type="checkbox" name="stock" value="1" defaultChecked={!!stock} /> Só com stock</label>
            <label><input type="checkbox" name="verif" value="1" defaultChecked={!!verif} /> Só lojas verificadas</label>
          </div>
        </details>
        <button className="btn btn-primary" type="submit">Aplicar</button>
        {(min || max || stock || aval || verif || local) && <Link className="btn btn-outline" href={limpar}>Limpar filtros</Link>}
      </form>

      {erro ? <div className="nx-empty"><h3>Sem ligação ao servidor</h3><p>{erro}</p></div>
        : produtos.length ? <div className="p-grid">{produtos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <div className="nx-empty"><h3>Nenhum produto encontrado</h3><p>Experimente outra categoria ou limpe os filtros.</p><Link className="btn btn-primary" href="/produtos">Ver todos</Link></div>}

      <Pager base="/produtos" params={base} page={meta.page || pagina} pages={meta.pages} />
    </div>
  );
}
