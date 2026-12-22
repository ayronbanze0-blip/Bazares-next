import '@/app/styles/vanilla/pages/comunidades.css';
import { request } from '@/lib/api';
import { cld, plural } from '@/lib/format';
import Link from 'next/link';
import JoinButton from '@/components/JoinButton';

const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Comunidades', description: 'Grupos de compradores e vendedores de Moçambique na Sokofy.', alternates: { canonical: '/comunidades' } };

export default async function Comunidades({ searchParams }) {
  const q = pick((await searchParams).q).trim();
  let grupos = [], erro = null;
  try { grupos = (await request('GET', '/groups', { params: { q: q || undefined, limit: 60 }, next: { revalidate: 60 } }))?.data?.groups || []; }
  catch (e) { erro = e?.message || 'Não foi possível carregar as comunidades.'; }
  return (
    <div className="nx-wrap">
      <h1 className="nx-h">Comunidades</h1>
      <p className="nx-sub">Grupos de compradores e vendedores. Entre numa e participe.</p>
      <p><Link className="btn btn-outline" href="/comunidades/nova">+ Criar comunidade</Link></p>
      <form className="nx-filtros" action="/comunidades" method="get" role="search"><input type="search" name="q" defaultValue={q} placeholder="Pesquisar comunidades" aria-label="Pesquisar" /><button className="btn btn-primary" type="submit">Pesquisar</button></form>
      {erro ? <div className="nx-empty"><p>{erro}</p></div> : !grupos.length ? <div className="nx-empty"><h3>Nenhuma comunidade encontrada</h3></div> : (
        <div className="nx-lojas">
          {grupos.map((g) => (
            <div key={g.id} className="nx-loja" style={{ display: 'block' }}>
              <div className="nx-capa" style={{ height: 80, ...(g.coverUrl ? { backgroundImage: `url('${cld(g.coverUrl, 600).replace(/'/g, '%27')}')` } : {}) }} />
              <Link href={`/comunidades/${g.slug || g.id}`} style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{g.name}</Link>
              <div className="u-caption">{plural(g.memberCount ?? 0, 'membro')}{g.privacy && g.privacy !== 'PUBLIC' ? ' · Privada' : ''}</div>
              {g.description && <p style={{ margin: '6px 0', overflowWrap: 'anywhere' }}>{String(g.description).slice(0, 140)}</p>}
              <JoinButton id={g.slug || g.id} membro={!!g.isMember} pedido={!!g.myRequest} aprovacao={!!g.joinApproval} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
