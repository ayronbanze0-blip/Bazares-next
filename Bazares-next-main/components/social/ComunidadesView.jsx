'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { cld, plural } from '@/lib/format';
import { useSession } from '@/lib/session';
import { CATS } from '@/lib/categorias';
import JoinButton from '@/components/JoinButton';
import Icone from '@/components/Icone';
import AvatarLoja from '@/components/marketplace/AvatarLoja';

// comunidades.html: separadores Descobrir / As minhas, pesquisa, faixa de categorias, ordenação e grelha.
const SACO = '<svg class="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';

export default function ComunidadesView({ iniciais, erroInicial, q0 = '' }) {
  const { logado } = useSession();
  const router = useRouter();
  const [ambito, setAmbito] = useState('discover'), [q, setQ] = useState(q0), [cat, setCat] = useState(''), [ordem, setOrdem] = useState(''), [pub, setPub] = useState(false);
  const [lista, setLista] = useState(iniciais), [erro, setErro] = useState(erroInicial);
  const gen = useRef(0), primeira = useRef(true);
  const carregar = useCallback(async () => {
    const g = ++gen.current; setErro(null);
    try { const r = await request('GET', '/groups', { params: { q: q.trim() || undefined, category: cat || undefined, mine: ambito === 'mine' ? 1 : undefined, limit: 60 } }); if (g === gen.current) setLista(r?.data?.groups || []); }
    catch (e) { if (g === gen.current) { setLista([]); setErro(e?.message || 'Não foi possível carregar as comunidades.'); } }
  }, [q, cat, ambito]);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; if (!erroInicial && !logado) return undefined; }
    const t = setTimeout(carregar, q ? 300 : 0); return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregar, logado]);

  let grupos = lista || [];
  if (pub) grupos = grupos.filter((g) => g.privacy !== 'PRIVATE');
  if (ordem === 'members') grupos = [...grupos].sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0));
  if (ordem === 'az') grupos = [...grupos].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt'));
  const filtrado = !!(q.trim() || cat || pub);
  const limpar = () => { setQ(''); setCat(''); setPub(false); };
  const Aba = ({ k, ico, t }) => <button type="button" className={`mf-tab${ambito === k ? ' active' : ''}`} role="tab" aria-selected={ambito === k} onClick={() => (k === 'mine' && !logado ? router.push('/entrar?next=/comunidades') : setAmbito(k))}><Icone n={ico} s={15} w={2} /> {t}</button>;
  const Ord = ({ on, f, children }) => <button type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={f}>{children}</button>;

  return (
    <div className="pg-body hm">
      <div className="pg-hero pg-hero--compact">
        <div className="pg-hero-content">
          <div className="section-pill"><Icone n="users" s={14} w={2} /> Comunidades</div>
          <h1>Comunidades Sokofy</h1>
          <p>Junta-te a grupos por interesse, cidade ou categoria</p>
          <div className="mf-tabs" style={{ margin: '14px 0 4px' }} role="tablist" aria-label="Comunidades"><Aba k="discover" ico="compass" t="Descobrir" /><Aba k="mine" ico="user" t="As minhas" /></div>
          <div className="pf-searchrow">
            <div className="u-relative">
              <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 'var(--fs-body)', color: 'var(--t4)' }}><Icone n="search" s={15} w={2} /></span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar comunidades…" aria-label="Pesquisar comunidades" style={{ paddingLeft: 40, borderRadius: 'var(--pill)', background: 'var(--surf2)', border: '1.5px solid var(--brd)', color: 'var(--text)', width: '100%' }} />
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => router.push('/comunidades/nova')}><Icone n="plus" s={14} w={2.4} /> Criar</button>
          </div>
        </div>
      </div>
      <div className="cat-strip u-mb-16">
        {[{ l: '', ico: SACO }, ...CATS].map((c) => <div key={c.l || 'tudo'} className={`cat-chip${cat === c.l ? ' on' : ''}`} role="button" tabIndex={0} onClick={() => setCat(c.l)} onKeyDown={(e) => e.key === 'Enter' && setCat(c.l)}><div className="ci" style={{ color: c.color }} dangerouslySetInnerHTML={{ __html: c.ico }} /><div className="cl">{c.l ? c.l.slice(0, 10) : 'Tudo'}</div></div>)}
      </div>
      <div className="cm-sort" role="group" aria-label="Ordenar e filtrar">
        <Ord on={ordem === ''} f={() => setOrdem('')}>Relevantes</Ord><Ord on={ordem === 'members'} f={() => setOrdem('members')}>Mais membros</Ord><Ord on={ordem === 'az'} f={() => setOrdem('az')}>A–Z</Ord><i /><Ord on={pub} f={() => setPub((v) => !v)}>Só públicas</Ord>
      </div>
      <div className="cm-total" role="status">{!erro && grupos.length ? `${plural(grupos.length, 'comunidade')}${ambito === 'mine' ? ' de que faz parte' : ''}` : ''}</div>
      {erro ? <div className="empty"><p>{erro}</p><button type="button" className="btn btn-soft btn-sm" onClick={carregar}>Tentar novamente</button></div> : !grupos.length ? (
        <div className="baz-grid"><div className="empty u-col-span"><div className="empty-ico"><Icone n="users" s={32} w={1.5} /></div>
          {ambito === 'mine' && !filtrado ? <><h3>Ainda não faz parte de nenhuma comunidade</h3><p>Descubra comunidades e junte-se às que lhe interessam.</p><button type="button" className="btn btn-primary btn-sm u-mt-14" onClick={() => setAmbito('discover')}>Descobrir comunidades</button></>
            : filtrado ? <><h3>Nenhuma comunidade encontrada</h3><p>{q.trim() ? `Sem resultados para “${q.trim()}”.` : 'Sem resultados nesta categoria.'} Experimente outros termos ou limpe os filtros.</p><button type="button" className="btn btn-soft btn-sm u-mt-14" onClick={limpar}>Limpar filtros</button></>
              : <><h3>Ainda não há comunidades</h3><p>Seja a primeira pessoa a criar uma.</p><button type="button" className="btn btn-primary btn-sm u-mt-14" onClick={() => router.push('/comunidades/nova')}>Criar comunidade</button></>}
        </div></div>
      ) : (
        <div id="cm-grid" className="baz-grid">
          {grupos.map((g) => {
            const priv = g.privacy && g.privacy !== 'PUBLIC';
            const capa = g.coverUrl ? cld(g.coverUrl, 480).replace(/'/g, '%27') : '';
            return (
              <div key={g.id} className="baz-card baz-card--compact card-hover cm-card">
                <Link href={`/comunidades/${g.slug || g.id}`} className={`baz-head cm-head${capa ? ' cm-head--cover' : ''}`} style={capa ? { backgroundImage: `linear-gradient(180deg,rgba(0,0,0,.08) 0%,rgba(0,0,0,.72) 100%),url('${capa}')` } : undefined}>
                  <AvatarLoja nome={g.name} size={capa ? 40 : 34} foto={g.coverUrl || null} />
                  <div className="cm-head-t"><div className="cm-name">{g.name}</div><span className="cm-privacy">{priv ? <><Icone n="lock" s={11} w={2.4} /> Privada</> : 'Pública'}</span></div>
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
