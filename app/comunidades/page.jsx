import { request } from '@/lib/api';
import { cld, plural } from '@/lib/format';
import Link from 'next/link';
import JoinButton from '@/components/JoinButton';
import Icone from '@/components/Icone';
import AvatarLoja from '@/components/marketplace/AvatarLoja';

const pick = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const metadata = { title: 'Comunidades', description: 'Grupos de compradores e vendedores de Moçambique na Sokofy.', alternates: { canonical: '/comunidades' } };

export default async function Comunidades({ searchParams }) {
  const q = pick((await searchParams).q).trim();
  let grupos = [], erro = null;
  try { grupos = (await request('GET', '/groups', { params: { q: q || undefined, limit: 60 }, next: { revalidate: 60 } }))?.data?.groups || []; }
  catch (e) { erro = e?.message || 'Não foi possível carregar as comunidades.'; }
  return (
    <div className="pg-body hm">
      <div className="pg-hero pg-hero--compact">
        <div className="pg-hero-content">
          <div className="section-pill"><Icone n="users" s={14} w={2} /> Comunidades</div>
          <h1>Comunidades Sokofy</h1>
          <p>Junta-te a grupos por interesse, cidade ou categoria</p>
          <form className="pf-searchrow" action="/comunidades" method="get" role="search">
            <div className="u-relative"><input type="search" name="q" defaultValue={q} placeholder="Pesquisar comunidades…" aria-label="Pesquisar comunidades" style={{ borderRadius: 'var(--pill)', background: 'var(--surf2)', border: '1.5px solid var(--brd)', color: 'var(--text)', width: '100%' }} /></div>
            <Link className="btn btn-primary btn-sm" href="/comunidades/nova">Criar</Link>
          </form>
        </div>
      </div>
      {erro ? <div className="empty"><p>{erro}</p></div> : !grupos.length ? <div className="empty"><h3>Nenhuma comunidade encontrada</h3></div> : (
        <div id="cm-grid" className="baz-grid">
          {grupos.map((g) => {
            const priv = g.privacy && g.privacy !== 'PUBLIC';
            const capa = g.coverUrl ? cld(g.coverUrl, 480).replace(/'/g, '%27') : '';
            return (
              <div key={g.id} className="baz-card baz-card--compact card-hover cm-card">
                <Link href={`/comunidades/${g.slug || g.id}`} className={`baz-head cm-head${capa ? ' cm-head--cover' : ''}`} style={capa ? { backgroundImage: `linear-gradient(180deg,rgba(0,0,0,.08) 0%,rgba(0,0,0,.72) 100%),url('${capa}')` } : undefined}>
                  <AvatarLoja nome={g.name} size={capa ? 40 : 34} foto={g.coverUrl || null} />
                  <div className="cm-head-t">
                    <div className="cm-name">{g.name}</div>
                    <span className="cm-privacy">{priv ? <><Icone n="lock" s={11} w={2.4} /> Privada</> : 'Pública'}</span>
                  </div>
                </Link>
                <div className="baz-body">
                  <p className="cm-desc">{g.description || 'Sem descrição.'}</p>
                  <div className="baz-footer cm-footer">
                    <span className="cm-members"><Icone n="users" s={13} w={2} /> <span className="cm-count">{plural(g.memberCount ?? 0, 'membro')}</span></span>
                    <span className="cm-action"><JoinButton id={g.slug || g.id} membro={!!g.isMember} pedido={!!g.myRequest} aprovacao={!!g.joinApproval} regras={g.rules} /></span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
