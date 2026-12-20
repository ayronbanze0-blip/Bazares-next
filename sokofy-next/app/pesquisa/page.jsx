import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import StoreCard from '@/components/StoreCard';
import { request } from '@/lib/api';
import Mente from '@/lib/mente';
import { CATS } from '@/lib/categorias';
import PesquisaSugestoes from '@/components/marketplace/PesquisaSugestoes';
import { TrackPesquisa } from '@/components/AnalyticsEventos';

const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Pesquisar', robots: { index: false, follow: true } };

// Pesquisa no servidor: produtos e lojas em paralelo (o vanilla fazia os dois pedidos no browser).
export default async function Pesquisa({ searchParams }) {
  const q = pick((await searchParams).q).trim();
  let produtos = [], lojas = [], erro = null, alt = '';
  if (q) {
    const [p, l] = await Promise.allSettled([
      request('GET', '/products', { params: { q, limit: 12, sort: 'new' } }),
      request('GET', '/bazars', { params: { q, limit: 6 } }),
    ]);
    produtos = p.status === 'fulfilled' ? p.value?.data?.products || [] : [];
    lojas = l.status === 'fulfilled' ? l.value?.data?.bazars || [] : [];
    // Sem nada? A Mente tenta erros de escrita e sinónimos (celular→telemóvel) antes de desistir.
    if (!produtos.length && !lojas.length && p.status === 'fulfilled') {
      let alts = []; try { alts = Mente.busca.alternativas(q, CATS.map((c) => c.l)).slice(0, 3); } catch {}
      for (const a of alts) {
        const r2 = await request('GET', '/products', { params: { q: a, limit: 12, sort: 'new' } }).catch(() => null);
        const ps = r2?.data?.products || [];
        if (ps.length) { produtos = ps; alt = a; break; }
      }
    }
    if (p.status === 'rejected' && l.status === 'rejected') erro = 'Não foi possível pesquisar agora. Tente novamente.';
  }
  return (
    <div className="nx-wrap">
      <form className="nx-filtros" action="/pesquisa" method="get" role="search">
        <PesquisaSugestoes defaultValue={q} autoFocus={!q} />
        <button className="btn btn-primary" type="submit">Pesquisar</button>
      </form>
      {q && !erro && <TrackPesquisa query={q} produtos={produtos.length} lojas={lojas.length} />}
      {!q ? <div className="nx-empty"><h3>O que procura?</h3><p>Pesquise por produto, marca ou loja.</p></div>
        : erro ? <div className="nx-empty"><h3>Sem ligação</h3><p>{erro}</p></div>
        : !produtos.length && !lojas.length ? <div className="nx-empty"><h3>Sem resultados para “{q}”</h3><p>Verifique a ortografia ou experimente outro termo.</p><Link className="btn btn-primary" href="/categorias">Ver categorias</Link></div>
        : <>
          {alt && <p className="u-caption" style={{ margin: '0 0 10px' }}>Sem resultados para <b>{q}</b>. A mostrar resultados para <b>{alt}</b>.</p>}
          {lojas.length > 0 && <><h2 className="nx-sec">Lojas</h2><div className="nx-lojas">{lojas.map((b) => <StoreCard key={b.id} b={b} />)}</div></>}
          {produtos.length > 0 && <><h2 className="nx-sec">Produtos</h2><div className="p-grid">{produtos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            <p style={{ textAlign: 'center', marginTop: 16 }}><Link className="btn btn-outline" href={`/produtos?q=${encodeURIComponent(q)}`}>Ver todos os produtos</Link></p></>}
        </>}
    </div>
  );
}
