import './ajustes.css';
import FaixaPreco from '@/components/marketplace/FaixaPreco';
import Link from 'next/link';
import Icone from '@/components/Icone';
import ProductCard from '@/components/ProductCard';
import Pager from '@/components/Pager';
import { request } from '@/lib/api';
import PesquisaSugestoes from '@/components/marketplace/PesquisaSugestoes';
import FiltrosExtra from '@/components/marketplace/FiltrosExtra';
import { CATS, catPorSlug, slugCat } from '@/lib/categorias';

const ESTADOS = ['Novo', 'Usado - Bom estado', 'Usado - Estado razoável', 'Para peças'];
const PROVINCIAS = ['Maputo', 'Matola', 'Gaza', 'Inhambane', 'Sofala', 'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa'];
const ORDENS = [['new', 'Recentes'], ['sales', 'Em alta'], ['rating', 'Mais avaliados'], ['price-asc', 'Menor preço'], ['price-desc', 'Maior preço']];
const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const cat = catPorSlug(pick(sp.categoria));
  const q = pick(sp.q);
  const filtrado = !!(q || pick(sp.stock) || pick(sp.aval) || pick(sp.verif) || pick(sp.local) || pick(sp.min) || pick(sp.max) || pick(sp.estado) || pick(sp.lat));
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
  const estado = ESTADOS.includes(pick(sp.estado)) ? pick(sp.estado) : '';
  const lat = ordem === 'distance' ? pick(sp.lat) : '', lng = ordem === 'distance' ? pick(sp.lng) : '';
  const pagina = Math.max(1, Number(pick(sp.pagina)) || 1);
  const cat = catPorSlug(pick(sp.categoria));
  const ia = pick(sp.ia) === '1' && !!q; // pesquisa inteligente: a IA interpreta categoria e preço, por isso os filtros manuais não se aplicam

  let produtos = [], meta = {}, erro = null;
  try {
    const r = ia ? await request('GET', '/search/smart', { params: { q, page: pagina, limit: 24 } }) : await request('GET', '/products', { params: { q, condition: estado, lat, lng, category: cat?.l, sort: ordem, page: pagina, limit: 24, minPrice: min, maxPrice: max, inStock: stock, minRating: aval, verified: verif, location: local }, next: { revalidate: 60 } });
    produtos = r?.data?.products || []; meta = r?.data?.meta || {};
  } catch (e) { erro = e?.message || 'Não foi possível carregar os produtos.'; }

  const base = { q, ia: ia ? '1' : '', categoria: cat ? slugCat(cat.l) : '', ordem: ordem !== 'new' ? ordem : '', min, max, stock, aval, verif, local, estado, lat, lng };
  const chip = (c) => { const p = new URLSearchParams(Object.entries({ ...base, categoria: c ? slugCat(c.l) : '' }).filter(([, v]) => v)).toString(); return `/produtos${p ? '?' + p : ''}`; };

  const limpar = cat ? `/produtos?categoria=${slugCat(cat.l)}` : '/produtos';
  const ordLink = (o) => { const p = new URLSearchParams(Object.entries({ ...base, ordem: o !== 'new' ? o : '' }).filter(([, v]) => v)).toString(); return `/produtos${p ? '?' + p : ''}`; };
  const CURTO = { 'Telemóveis e Acessórios': 'Telemóveis', 'Saúde e Beleza': 'Beleza', 'Electrodomésticos': 'Electrodom.' };
  const nFilt = [min, max, stock, aval, verif, local, estado].filter(Boolean).length;
  const titulo = cat ? cat.l : q ? `Resultados para “${q}”` : 'Produtos';
  return (
    <div className="pg-pp">
      <div className="pg-body hm pp-page" id="pp-view">
        <header className="xp-head pp-head2"><span className="xp-head-ico xp-head-ico--blue"><Icone n="bag" s={20} w={2.2} /></span><div className="xp-head-text"><h1 className={titulo === 'Produtos' ? 'tb-dup' : undefined}>{titulo}</h1><p>Lojas e vendedores de todo o país, num só sítio</p></div></header>
        <ul className="pp-trust" aria-label="Garantias do Sokofy">
          <li><Icone n="shield" s={16} w={2} /><b>Lojas verificadas</b></li><li><Icone n="card" s={16} w={2} /><b>M-Pesa · e-Mola</b></li><li><Icone n="lock" s={16} w={2} /><b>Compra segura</b></li>
        </ul>

        {/* Formulário GET: funciona sem JavaScript e deixa o URL partilhável */}
        <form action="/produtos" method="get">
          {cat && <input type="hidden" name="categoria" value={slugCat(cat.l)} />}
          {ordem !== 'new' && <input type="hidden" name="ordem" value={ordem} />}
          {lat && <><input type="hidden" name="lat" value={lat} /><input type="hidden" name="lng" value={lng} /></>}
          <div className="pf-searchrow pp-tools reveal">
            <div className="pp-search"><span className="pp-search-ic"><Icone n="search" s={18} w={2} /></span><PesquisaSugestoes defaultValue={q} placeholder="Pesquisar produtos..." /></div>
            <label className={`btn btn-soft btn-sm u-nowrap pp-ai${ia ? ' on' : ''}`} title="Pesquisa em linguagem natural, ex: vestido azul até 1500 MT"><input type="checkbox" name="ia" value="1" defaultChecked={ia} style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }} /><Icone n="sparkle" s={16} w={2} /><span>IA</span></label>
          <details className="nx-avanc" open={nFilt > 0}>
            <summary className="btn btn-soft btn-sm pf-filtbtn pp-filtbtn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg><span className="pf-filtbtn-lbl">Filtros</span>{nFilt ? <i className="pp-filt-n">{nFilt}</i> : null}</summary>
            <div className="pfilt-panel" style={{ display: 'block' }}>
              <div className="pfilt-row"><label>Preço (MT)</label><FaixaPreco key={`${min}-${max}`} min={min} max={max} /></div>
              <div className="pfilt-row"><label>Localização</label><input type="text" name="local" list="provincias" defaultValue={local} placeholder="Ex.: Maputo" aria-label="Localização" maxLength={60} /></div>
              <datalist id="provincias">{PROVINCIAS.map((n) => <option key={n} value={n} />)}</datalist>
              <div className="pfilt-row"><label>Estado</label><select name="estado" defaultValue={estado} aria-label="Estado do produto"><option value="">Qualquer estado</option>{ESTADOS.map((n) => <option key={n}>{n}</option>)}</select></div>
              <div className="pfilt-row"><label>Avaliação</label><select name="aval" defaultValue={aval} aria-label="Avaliação mínima"><option value="">Qualquer avaliação</option><option value="4">4 estrelas ou mais</option><option value="3">3 estrelas ou mais</option></select></div>
              <div className="pfilt-row"><label><input type="checkbox" name="stock" value="1" defaultChecked={!!stock} /> Só com stock</label><label><input type="checkbox" name="verif" value="1" defaultChecked={!!verif} /> Só lojas verificadas</label></div>
              <div className="pfilt-row" style={{ justifyContent: 'flex-end', alignItems: 'flex-end' }}><button type="submit" className="btn btn-primary btn-sm">Aplicar</button>{nFilt > 0 && <Link className="btn btn-soft btn-sm" href={limpar}>Limpar</Link>}</div>
            </div>
          </details>
          </div>
        </form>

        <div className="xp-cats-wrap" id="xp-cats-wrap">
          <div className="xp-cats xp-strip xp-bleed" id="xp-cats">
            <Link href={chip(null)} className={`xp-cat${!cat ? ' on' : ''}`} data-cat=""><span className="xp-cat-ico" style={{ background: 'var(--surf2)', color: 'var(--b-700)' }}><Icone n="grid" s={20} w={2} /></span><span className="xp-cat-lbl">Tudo</span></Link>
            {CATS.map((c) => <Link key={c.l} href={chip(c)} className={`xp-cat${cat?.l === c.l ? ' on' : ''}`} data-cat={c.l}><span className="xp-cat-ico" style={{ background: `${c.color || '#64748B'}1F`, color: c.color || '#64748B' }}><span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: c.ico || '' }} /></span><span className="xp-cat-lbl">{CURTO[c.l] || c.l}</span></Link>)}
          </div>
        </div>
        <div className="exp-sort" id="pp-sort" role="group" aria-label="Ordenar">
          {ORDENS.map(([v, l]) => <Link key={v} href={ordLink(v)} className={`exp-sort-btn${ordem === v ? ' on' : ''}`} data-sort={v}>{l}</Link>)}
        </div>
        <FiltrosExtra base={base} />
        <div className="pp-bar"><div id="pp-total" className="pp-total" aria-live="polite">{meta.total != null ? <><b style={{ color: 'var(--b-600)' }}>{meta.total}</b> {meta.total === 1 ? 'produto disponível' : 'produtos disponíveis'}</> : ''}</div></div>

        {erro ? <div className="empty"><h3>Sem ligação ao servidor</h3><p>{erro}</p><a className="btn btn-primary" href="/produtos">Tentar novamente</a></div>
          : produtos.length ? <div id="pp-grid" className="p-grid pp-grid">{produtos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            : <div className="empty"><h3>Nenhum produto encontrado</h3><p>Experimente outra categoria ou limpe os filtros.</p><Link className="btn btn-primary" href="/produtos">Ver todos</Link></div>}

        <Pager base="/produtos" params={base} page={meta.page || pagina} pages={meta.pages} />
      </div>
    </div>
  );
}
