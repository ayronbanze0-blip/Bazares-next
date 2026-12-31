'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { timeAgo, cld } from '@/lib/format';
import Icone from '@/components/Icone';
import GestaoComunidade, { funcaoDe } from './GestaoComunidade';
import { perguntar } from '@/lib/camadas';
import { ChatAvatar } from './chat-ui';
import AccoesPost from './AccoesPost';
import EditarComunidade from './EditarComunidade';
import Visor from '@/components/ui/Visor';
import TextoComMencoes from '@/components/forms/TextoComMencoes';
import { partilharLigacao } from '@/lib/partilhar';
import { comprimir } from '@/lib/imagem';
import { avisar } from '@/lib/avisos';
import FolhasGrupo from './FolhasGrupo';
import Cadeia from '@/components/descoberta/Cadeia';

export default function Comunidade({ slug }) {
  const [convidar, setConvidar] = useState(false), [verMembros, setVerMembros] = useState(false);
  const { user, logado } = useSession();
  const [g, setG] = useState(null);
  const [posts, setPosts] = useState(null);
  const [txt, setTxt] = useState('');
  const [fotos, setFotos] = useState([]), [visor, setVisor] = useState(null);
  const [editar, setEditar] = useState(false), [editPost, setEditPost] = useState(null);
  const [caras, setCaras] = useState([]);
  useEffect(() => { if (g?.isMember) request('GET', `/groups/${encodeURIComponent(slug)}/members`, { params: { limit: 5 } }).then((r) => setCaras((r?.data?.members || []).slice(0, 5))).catch(() => {}); }, [g?.isMember, slug]);
  const [folha, setFolha] = useState(null);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [aba, setAba] = useState('posts');
  const [q, setQ] = useState('');
  const carregar = useCallback(async () => {
    try { const d = (await request('GET', `/groups/${encodeURIComponent(slug)}`))?.data; setG(d?.group || d); } catch (e) { setErro(e?.status === 404 ? 'Grupo não encontrado.' : e?.message || 'Não foi possível carregar.'); setG(false); return; }
    try { setPosts((await request('GET', `/groups/${encodeURIComponent(slug)}/posts`, { params: { limit: 30 } }))?.data?.posts || []); } catch { setPosts([]); }
  }, [slug]);
  useEffect(() => { carregar(); }, [carregar]);

  async function guardarPost(p) {
    if (!editPost.text.trim() && !urls(p).length) return setErro('A publicação não pode ficar vazia.');
    try { await request('PUT', `/groups/${encodeURIComponent(slug)}/posts/${encodeURIComponent(p.id)}`, { body: { text: editPost.text.trim() } }); setEditPost(null); await carregar(); }
    catch (er) { setErro(er?.message || 'Não foi possível editar.'); }
  }
  async function corpo() {
    if (!fotos.length) return { text: txt.trim() };
    const fd = new FormData(); fd.append('text', txt.trim());
    for (const f of fotos) { const c = await comprimir(f).catch(() => f); fd.append('images', c, f.name); }
    return fd;
  }
  const urls = (p) => (p.images || []).map((i) => i.url || i);
  const grelha = (lista) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))', gap: 4, margin: '8px 0' }}>{lista.map((u, i) => <button key={u + i} type="button" aria-label={`Ver foto ${i + 1}`} style={{ padding: 0, border: 0, background: 'none' }} onClick={() => setVisor({ imagens: lista, inicio: i })}><img src={cld(u, 400)} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 8 }} /></button>)}</div>;
  async function publicar(e) {
    e.preventDefault();
    if (busy || (!txt.trim() && !fotos.length)) return; setBusy(true); setErro('');
    try { const r = await request('POST', `/groups/${encodeURIComponent(slug)}/posts`, { body: await corpo() }); if (r?.data?.pending) avisar('Enviado. Aparece depois de aprovado.', 'ok'); setTxt(''); setFotos([]); await carregar(); }
    catch (er) { setErro(er?.message || 'Não foi possível publicar.'); }
    setBusy(false);
  }
  async function apagar(p) { if (!await perguntar('Apagar esta publicação?')) return; try { await request('DELETE', `/groups/${encodeURIComponent(slug)}/posts/${encodeURIComponent(p.id)}`); await carregar(); } catch (er) { setErro(er?.message || 'Não foi possível apagar.'); } }
  // POST /groups/:g/posts/:p/pin alterna fixar/desafixar (só ADMIN/MODERADOR).
  async function fixar(p) { try { await request('POST', `/groups/${encodeURIComponent(slug)}/posts/${encodeURIComponent(p.id)}/pin`, { body: {} }); await carregar(); } catch (er) { setErro(er?.message || 'Não foi possível fixar.'); } }

  if (g === null) return <div id="view" className="fbg-page"><div className="empty" aria-busy="true">A carregar…</div></div>;
  if (g === false) return <div id="view" className="fbg-page"><div className="empty"><div className="empty-ico"><Icone n="users" s={32} w={1.5} /></div><h3>{erro}</h3><Link className="btn btn-ghost btn-sm u-mt-14" href="/comunidades"><Icone n="chevronLeft" s={16} w={2} /> Ver grupos</Link></div></div>;
  const priv = g.privacy === 'PRIVATE';
  const n = Number(g.memberCount) || 0;
  const staff = g.isMember && ['ADMIN', 'MODERATOR'].includes(funcaoDe(g, user?.id));
  const criada = g.createdAt ? new Date(g.createdAt).toLocaleDateString('pt-MZ', { month: 'short', year: 'numeric' }).replace('.', '') : '—';
  const Aba = ({ id, children }) => <button type="button" className={`fbg-tab ${aba === id ? 'active' : ''}`} onClick={() => (id === 'membros' && !staff ? setVerMembros(true) : setAba(id))}>{children}</button>;
  const filtrados = (posts || []).filter((p) => `${p.text || p.content || ''} ${p.author?.name || p.user?.name || ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div id="view" className="fbg-page">
      <div className="fbg-cover" style={g.coverUrl ? { backgroundImage: `url('${cld(g.coverUrl, 1200).replace(/'/g, '%27')}')` } : undefined} />
      <div className="fbg-info">
        <h1 className="fbg-name">{g.name}</h1>
        {caras.length > 0 && <div style={{ display: 'flex', paddingLeft: 8 }} aria-hidden="true">{caras.map((m) => { const u = m.user || m; return <span key={u.id} style={{ marginLeft: -8 }}><ChatAvatar nome={u.name} size={28} foto={u.avatarUrl} /></span>; })}</div>}
        <div className="fbg-meta">
          <span className="fbg-chip">{priv ? <><Icone n="lock" s={12} w={2.2} /> Privado</> : 'Público'}</span>
          {g.category && <span className="fbg-chip">{g.category}</span>}
          {g.joinApproval && <span className="fbg-chip">Com aprovação</span>}
        </div>
        <div className="fbg-stats">
          <div><b>{n}</b><span>{n === 1 ? 'Membro' : 'Membros'}</span></div>
          <div><b>{g.postCount ?? (posts ? posts.length : 0)}</b><span>Publicações</span></div>
          <div><b>{criada}</b><span>Criado</span></div>
        </div>
        <div className="fbg-btns">
          {g.isMember
            ? <button className="btn btn-soft" type="button" onClick={() => setFolha('sair')}><Icone n="check" s={16} w={2} /> Sair do grupo</button>
            : g.myRequest ? <button className="btn btn-soft" type="button" disabled>Pedido enviado</button> : <button className="btn btn-primary" type="button" onClick={() => (logado ? setFolha('entrar') : window.location.assign('/entrar'))}>Entrar no grupo</button>}
        </div>
      </div>
      <div className="fbg-tabs">
        <Aba id="posts">Discussão</Aba>
        {g.isMember && <Aba id="membros">{staff ? 'Membros e pedidos' : 'Membros'}</Aba>}
        <Aba id="fotos">Fotos</Aba>
        <Aba id="sobre">Sobre</Aba>
        {g.isMember && funcaoDe(g, user?.id) === 'ADMIN' && <button type="button" className="fbg-tab" onClick={() => setEditar(true)}>Gerir</button>}
        {g.isMember && <button type="button" className="fbg-tab" onClick={() => setConvidar(true)}>Convidar</button>}
        <button type="button" className="fbg-tab" onClick={() => setFolha('menu')}>Mais</button>
        {folha && <FolhasGrupo inicio={folha} g={g} slug={slug} staff={staff} euId={user?.id} admin={g.isMember && funcaoDe(g, user?.id) === 'ADMIN'} fechar={() => setFolha(null)} aoMudar={carregar} abrir={{ membros: () => setAba('membros'), convidar: () => setConvidar(true), editar: () => setEditar(true) }} />}
        {verMembros && <Cadeia inicio={{ t: 'membros', id: slug, nome: 'Membros' }} fechar={() => setVerMembros(false)} />}
        {convidar && <Cadeia grupo={{ nome: g.name, url: window.location.href }} fechar={() => setConvidar(false)} />}
      </div>
      {erro && <p className="alert a-err" role="alert" style={{ margin: '0 12px 8px' }}>{erro}</p>}
      {aba === 'posts' && (
        <div className="fbg-panel" style={{ display: 'flex' }}>
          {g.isMember
            ? <form className="card" onSubmit={publicar} style={{ padding: '12px 14px' }}>
                <div className="fbg-composer-row"><TextoComMencoes value={txt} onChange={setTxt} rows={1} maxLength={2000} placeholder="Escreva algo para o grupo..." aria-label="Nova publicação" /></div>
                {fotos.length > 0 && <p className="u-caption">{fotos.length} foto(s) <button type="button" className="nx-link" onClick={() => setFotos([])}>Remover</button></p>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--brd)', paddingTop: 8, marginTop: 10 }}>
                  <label className="btn btn-soft btn-sm"><Icone n="camera" s={16} w={2} /> Fotos<input type="file" accept="image/*" multiple hidden onChange={(e) => { setFotos([...e.target.files].slice(0, 4)); e.target.value = ''; }} /></label><button className="btn btn-primary btn-sm" type="submit" disabled={busy || (!txt.trim() && !fotos.length)}>{busy ? 'A publicar…' : 'Publicar'}</button></div>
              </form>
            : <div className="card" style={{ padding: 14, textAlign: 'center', fontSize: 13, color: 'var(--t3)' }}>Entre no grupo para publicar e comentar.</div>}
          {posts?.length > 3 && <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar nas publicações" aria-label="Pesquisar nas publicações" />}
          <div id="cm-posts-list">
            {posts === null ? <div className="empty" aria-busy="true">A carregar…</div> : posts.length > 0 && !filtrados.length ? <div className="empty"><h3>Nada encontrado</h3></div> : !posts.length ? <div className="empty"><h3>Ainda sem publicações</h3></div> : filtrados.map((p) => (
              <article key={p.id} className={`card ${p.pinned ? 'cm-pinned' : ''}`} style={{ padding: 0 }}>
                {p.pinned && <div className="cm-pin"><Icone n="pin" s={13} w={2} /> Publicação fixada</div>}
                <div style={{ padding: '12px 14px' }}>
                  <b>{p.author?.name || p.user?.name || 'Membro'}</b> <span className="u-caption">· {timeAgo(p.createdAt)}</span>
                  {editPost?.id === p.id
                    ? <div><textarea className="input" rows={3} aria-label="Editar publicação" value={editPost.text} onChange={(e) => setEditPost({ id: p.id, text: e.target.value })} /><button type="button" className="btn btn-primary btn-xs" onClick={() => guardarPost(p)}>Guardar</button> <button type="button" className="btn btn-ghost btn-xs" onClick={() => setEditPost(null)}>Cancelar</button></div>
                    : <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{p.text || p.content}</p>}
                  {urls(p).length > 0 && grelha(urls(p))}
                  {g.isMember && <AccoesPost p={p} meu={!!user?.id && (p.authorId || p.author?.id) === user.id} />}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {staff && <button className="btn btn-soft btn-sm" type="button" onClick={() => fixar(p)}>{p.pinned ? 'Desafixar' : 'Fixar no topo'}</button>}
                    {logado && (p.authorId === user?.id || p.author?.id === user?.id) && <button className="btn btn-soft btn-sm" type="button" onClick={() => setEditPost({ id: p.id, text: p.text || p.content || '' })}>Editar</button>}
                     {logado && (p.authorId === user?.id || p.author?.id === user?.id) && <button className="btn btn-soft btn-sm" type="button" onClick={() => apagar(p)}>Apagar</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
      {aba === 'membros' && g.isMember && <div className="fbg-panel" style={{ display: 'flex' }}><GestaoComunidade g={g} euId={user?.id} aoMudar={carregar} /></div>}
      {aba === 'fotos' && <div className="fbg-panel" style={{ display: 'flex' }}>{(posts || []).some((p) => urls(p).length) ? grelha((posts || []).flatMap(urls)) : <div className="empty"><h3>Sem fotos</h3></div>}</div>}
      {editar && <EditarComunidade g={g} slug={slug} fechar={() => setEditar(false)} aoMudar={carregar} />}
      {visor && <Visor {...visor} fechar={() => setVisor(null)} />}
      {aba === 'sobre' && (
        <div className="fbg-panel" style={{ display: 'flex' }}>
          <div className="card" style={{ padding: '14px 16px' }}>
            <h4>Sobre este grupo</h4>
            <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{g.description || 'Sem descrição.'}</p>
          </div>
          {g.rules && <div className="card" style={{ padding: '14px 16px' }}><h4>Regras</h4><p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{g.rules}</p></div>}
        </div>
      )}
    </div>
  );
}
