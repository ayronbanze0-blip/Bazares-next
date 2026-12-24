'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { timeAgo, cld } from '@/lib/format';
import Icone from '@/components/Icone';
import JoinButton from '@/components/JoinButton';
import GestaoComunidade, { funcaoDe } from './GestaoComunidade';
import { perguntar } from '@/lib/camadas';

export default function Comunidade({ slug }) {
  const { user, logado } = useSession();
  const [g, setG] = useState(null);
  const [posts, setPosts] = useState(null);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [aba, setAba] = useState('posts');
  const [q, setQ] = useState('');
  const carregar = useCallback(async () => {
    try { const d = (await request('GET', `/groups/${encodeURIComponent(slug)}`))?.data; setG(d?.group || d); } catch (e) { setErro(e?.status === 404 ? 'Comunidade não encontrada.' : e?.message || 'Não foi possível carregar.'); setG(false); return; }
    try { setPosts((await request('GET', `/groups/${encodeURIComponent(slug)}/posts`, { params: { limit: 30 } }))?.data?.posts || []); } catch { setPosts([]); }
  }, [slug]);
  useEffect(() => { carregar(); }, [carregar]);

  async function publicar(e) {
    e.preventDefault();
    if (busy || !txt.trim()) return; setBusy(true); setErro('');
    try { await request('POST', `/groups/${encodeURIComponent(slug)}/posts`, { body: { text: txt.trim() } }); setTxt(''); await carregar(); }
    catch (er) { setErro(er?.message || 'Não foi possível publicar.'); }
    setBusy(false);
  }
  async function apagar(p) { if (!await perguntar('Apagar esta publicação?')) return; try { await request('DELETE', `/groups/${encodeURIComponent(slug)}/posts/${encodeURIComponent(p.id)}`); await carregar(); } catch (er) { setErro(er?.message || 'Não foi possível apagar.'); } }
  // POST /groups/:g/posts/:p/pin alterna fixar/desafixar (só ADMIN/MODERADOR).
  async function fixar(p) { try { await request('POST', `/groups/${encodeURIComponent(slug)}/posts/${encodeURIComponent(p.id)}/pin`, { body: {} }); await carregar(); } catch (er) { setErro(er?.message || 'Não foi possível fixar.'); } }
  async function sair() { if (!await perguntar('Sair desta comunidade?')) return; try { await request('POST', `/groups/${encodeURIComponent(slug)}/leave`, { body: {} }); await carregar(); } catch (er) { setErro(er?.message || 'Não foi possível sair.'); } }

  if (g === null) return <div id="view" className="fbg-page"><div className="empty" aria-busy="true">A carregar…</div></div>;
  if (g === false) return <div id="view" className="fbg-page"><div className="empty"><div className="empty-ico"><Icone n="users" s={32} w={1.5} /></div><h3>{erro}</h3><Link className="btn btn-ghost btn-sm u-mt-14" href="/comunidades"><Icone n="chevronLeft" s={16} w={2} /> Ver comunidades</Link></div></div>;
  const priv = g.privacy === 'PRIVATE';
  const n = Number(g.memberCount) || 0;
  const staff = g.isMember && ['ADMIN', 'MODERATOR'].includes(funcaoDe(g, user?.id));
  const criada = g.createdAt ? new Date(g.createdAt).toLocaleDateString('pt-MZ', { month: 'short', year: 'numeric' }).replace('.', '') : '—';
  const Aba = ({ id, children }) => <button type="button" className={`fbg-tab ${aba === id ? 'active' : ''}`} onClick={() => setAba(id)}>{children}</button>;
  const filtrados = (posts || []).filter((p) => `${p.text || p.content || ''} ${p.author?.name || p.user?.name || ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div id="view" className="fbg-page">
      <div className="fbg-cover" style={g.coverUrl ? { backgroundImage: `url('${cld(g.coverUrl, 1200).replace(/'/g, '%27')}')` } : undefined} />
      <div className="fbg-info">
        <h1 className="fbg-name">{g.name}</h1>
        <div className="fbg-meta">
          <span className="fbg-chip">{priv ? <><Icone n="lock" s={12} w={2.2} /> Privada</> : 'Pública'}</span>
          {g.category && <span className="fbg-chip">{g.category}</span>}
          {g.joinApproval && <span className="fbg-chip">Com aprovação</span>}
        </div>
        <div className="fbg-stats">
          <div><b>{n}</b><span>{n === 1 ? 'Membro' : 'Membros'}</span></div>
          <div><b>{g.postCount ?? (posts ? posts.length : 0)}</b><span>Publicações</span></div>
          <div><b>{criada}</b><span>Criada</span></div>
        </div>
        <div className="fbg-btns">
          {g.isMember
            ? <button className="btn btn-soft" type="button" onClick={sair}><Icone n="check" s={16} w={2} /> Sair da comunidade</button>
            : <JoinButton id={g.slug || g.id} membro={false} pedido={!!g.myRequest} aprovacao={!!g.joinApproval} regras={g.rules} />}
        </div>
      </div>
      <div className="fbg-tabs">
        <Aba id="posts">Discussão</Aba>
        {g.isMember && <Aba id="membros">{staff ? 'Membros e pedidos' : 'Membros'}</Aba>}
        <Aba id="sobre">Sobre</Aba>
      </div>
      {erro && <p className="alert a-err" role="alert" style={{ margin: '0 12px 8px' }}>{erro}</p>}
      {aba === 'posts' && (
        <div className="fbg-panel" style={{ display: 'flex' }}>
          {g.isMember
            ? <form className="card" onSubmit={publicar} style={{ padding: '12px 14px' }}>
                <div className="fbg-composer-row"><textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={1} maxLength={2000} placeholder="Escreva algo para a comunidade..." aria-label="Nova publicação" /></div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--brd)', paddingTop: 8, marginTop: 10 }}><button className="btn btn-primary btn-sm" type="submit" disabled={busy || !txt.trim()}>{busy ? 'A publicar…' : 'Publicar'}</button></div>
              </form>
            : <div className="card" style={{ padding: 14, textAlign: 'center', fontSize: 13, color: 'var(--t3)' }}>Entre na comunidade para publicar e comentar.</div>}
          {posts?.length > 3 && <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar nas publicações" aria-label="Pesquisar nas publicações" />}
          <div id="cm-posts-list">
            {posts === null ? <div className="empty" aria-busy="true">A carregar…</div> : posts.length > 0 && !filtrados.length ? <div className="empty"><h3>Nada encontrado</h3></div> : !posts.length ? <div className="empty"><h3>Ainda sem publicações</h3></div> : filtrados.map((p) => (
              <article key={p.id} className={`card ${p.pinned ? 'cm-pinned' : ''}`} style={{ padding: 0 }}>
                {p.pinned && <div className="cm-pin"><Icone n="pin" s={13} w={2} /> Publicação fixada</div>}
                <div style={{ padding: '12px 14px' }}>
                  <b>{p.author?.name || p.user?.name || 'Membro'}</b> <span className="u-caption">· {timeAgo(p.createdAt)}</span>
                  <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{p.text || p.content}</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {staff && <button className="btn btn-soft btn-sm" type="button" onClick={() => fixar(p)}>{p.pinned ? 'Desafixar' : 'Fixar no topo'}</button>}
                    {logado && (p.authorId === user?.id || p.author?.id === user?.id) && <button className="btn btn-soft btn-sm" type="button" onClick={() => apagar(p)}>Apagar</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
      {aba === 'membros' && g.isMember && <div className="fbg-panel" style={{ display: 'flex' }}><GestaoComunidade g={g} euId={user?.id} aoMudar={carregar} /></div>}
      {aba === 'sobre' && (
        <div className="fbg-panel" style={{ display: 'flex' }}>
          <div className="card" style={{ padding: '14px 16px' }}>
            <h4>Sobre esta comunidade</h4>
            <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{g.description || 'Sem descrição.'}</p>
          </div>
          {g.rules && <div className="card" style={{ padding: '14px 16px' }}><h4>Regras</h4><p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{g.rules}</p></div>}
        </div>
      )}
    </div>
  );
}
