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
import PublicarNoGrupo from './PublicarNoGrupo';
import Folha from '@/components/financeiro/Folha';
import Cadeia from '@/components/descoberta/Cadeia';

export default function Comunidade({ slug }) {
  const [convidar, setConvidar] = useState(false), [verMembros, setVerMembros] = useState(false);
  const { user, logado } = useSession();
  const [g, setG] = useState(null);
  const [posts, setPosts] = useState(null);
  const [txt, setTxt] = useState('');
  const [como, setComo] = useState('pessoa');
  const [fotos, setFotos] = useState([]), [visor, setVisor] = useState(null);
  const [editar, setEditar] = useState(false), [editPost, setEditPost] = useState(null);
  const [caras, setCaras] = useState([]);
  useEffect(() => { if (g?.isMember) request('GET', `/groups/${encodeURIComponent(slug)}/members`, { params: { limit: 5 } }).then((r) => setCaras((r?.data?.members || []).slice(0, 5))).catch(() => {}); }, [g?.isMember, slug]);
  const [folha, setFolha] = useState(null);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [aba, setAba] = useState('posts');
  const [criar, setCriar] = useState(false);
  const [q, setQ] = useState('');
  const [pendentes, setPendentes] = useState(0), [aguarda, setAguarda] = useState(false), [opcoes, setOpcoes] = useState(null);
  const carregar = useCallback(async () => {
    try { const d = (await request('GET', `/groups/${encodeURIComponent(slug)}`))?.data; setG(d?.group || d); } catch (e) { setErro(e?.status === 404 ? 'Grupo não encontrado.' : e?.message || 'Não foi possível carregar.'); setG(false); return; }
    try { setPosts((await request('GET', `/groups/${encodeURIComponent(slug)}/posts`, { params: { limit: 30 } }))?.data?.posts || []); } catch { setPosts([]); }
  }, [slug]);
  useEffect(() => { carregar(); }, [carregar]);
  // Administração: quantas publicações esperam aprovação (volta a ler ao fechar a folha de aprovação).
  const gereGrupo = !!g?.isMember && ['ADMIN', 'MODERATOR'].includes(funcaoDe(g, user?.id));
  useEffect(() => { if (gereGrupo && !folha) request('GET', `/groups/${encodeURIComponent(slug)}/pending`).then((r) => setPendentes((r?.data?.posts || []).length)).catch(() => {}); }, [gereGrupo, folha, slug]);

  async function guardarPost(p) {
    if (!editPost.text.trim() && !urls(p).length) return setErro('A publicação não pode ficar vazia.');
    try { await request('PUT', `/groups/${encodeURIComponent(slug)}/posts/${encodeURIComponent(p.id)}`, { body: { text: editPost.text.trim() } }); setEditPost(null); await carregar(); }
    catch (er) { setErro(er?.message || 'Não foi possível editar.'); }
  }
  async function corpo() {
    const publishAs = como === 'pessoa' ? undefined : como;
    if (!fotos.length) return { text: txt.trim(), publishAs };
    const fd = new FormData(); fd.append('text', txt.trim()); if (publishAs) fd.append('publishAs', publishAs);
    for (const f of fotos) { const c = await comprimir(f).catch(() => f); fd.append('images', c, f.name); }
    return fd;
  }
  const urls = (p) => (p.images || []).map((i) => i.url || i);
  const grelha = (lista) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))', gap: 4, margin: '8px 0' }}>{lista.map((u, i) => <button key={u + i} type="button" aria-label={`Ver foto ${i + 1}`} style={{ padding: 0, border: 0, background: 'none' }} onClick={() => setVisor({ imagens: lista, inicio: i })}><img src={cld(u, 400)} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 8 }} /></button>)}</div>;
  const fotosPost = (lista) => (
    <div className={`gf-fotos n${Math.min(lista.length, 3)}`}>
      {lista.slice(0, 3).map((u, i) => <button key={u + i} type="button" aria-label={`Ver foto ${i + 1}`} onClick={() => setVisor({ imagens: lista, inicio: i })}><img src={cld(u, i || lista.length > 1 ? 500 : 1000)} alt="" loading="lazy" />{i === 2 && lista.length > 3 && <span>+{lista.length - 3}</span>}</button>)}
    </div>
  );
  async function publicar(e) {
    e.preventDefault();
    if (busy || (!txt.trim() && !fotos.length)) return; setBusy(true); setErro('');
    try { const r = await request('POST', `/groups/${encodeURIComponent(slug)}/posts`, { body: await corpo() }); if (r?.data?.pending) setAguarda(true); if (r?.data?.pending) avisar('Enviado. Aparece depois de aprovado.', 'ok'); setTxt(''); setFotos([]); setCriar(false); await carregar(); }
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
        <p className="gf-sub"><Icone n={priv ? 'lock' : 'globe'} s={13} w={2} /> Grupo {priv ? 'privado' : 'público'} · <b>{n}</b> {n === 1 ? 'membro' : 'membros'}{g.category ? ` · ${g.category}` : ''}</p>
        <div className="gf-linha">
          {caras.length > 0 && <button type="button" className="gf-caras" aria-label="Ver membros" onClick={() => (staff ? setAba('membros') : setVerMembros(true))}>{caras.map((m) => { const u = m.user || m; return <ChatAvatar key={u.id} nome={u.name} size={30} foto={u.avatarUrl} />; })}</button>}
          {g.isMember
            ? <><button className="btn btn-primary gf-cta" type="button" onClick={() => setConvidar(true)}><Icone n="userPlus" s={16} w={2} /> Convidar</button><button className="btn btn-soft gf-sair" type="button" aria-label="Sair do grupo" onClick={() => setFolha('sair')}><Icone n="check" s={16} w={2} /> Membro</button></>
            : g.myRequest ? <button className="btn btn-soft gf-cta" type="button" disabled>Pedido enviado</button> : <button className="btn btn-primary gf-cta" type="button" onClick={() => (logado ? setFolha('entrar') : window.location.assign('/entrar'))}>Entrar no grupo</button>}
        </div>
      </div>
      <div className="fbg-tabs">
        <Aba id="posts">Novidades</Aba>
        <Aba id="fotos">Fotos</Aba>
        {g.isMember && <Aba id="membros">{staff ? 'Membros e pedidos' : 'Membros'}</Aba>}
        <Aba id="sobre">Sobre</Aba>
        {g.isMember && funcaoDe(g, user?.id) === 'ADMIN' && <button type="button" className="fbg-tab" onClick={() => setEditar(true)}>Gerir</button>}
        <button type="button" className="fbg-tab" onClick={() => setFolha('menu')}>Mais</button>
        {folha && <FolhasGrupo inicio={folha} g={g} slug={slug} staff={staff} euId={user?.id} admin={g.isMember && funcaoDe(g, user?.id) === 'ADMIN'} fechar={() => setFolha(null)} aoMudar={carregar} abrir={{ membros: () => setAba('membros'), convidar: () => setConvidar(true), editar: () => setEditar(true) }} />}
        {verMembros && <Cadeia inicio={{ t: 'membros', id: slug, nome: 'Membros' }} fechar={() => setVerMembros(false)} />}
        {convidar && <Cadeia grupo={{ nome: g.name, url: window.location.href }} fechar={() => setConvidar(false)} />}
      </div>
      {erro && <p className="alert a-err" role="alert" style={{ margin: '0 12px 8px' }}>{erro}</p>}
      {aba === 'posts' && (
        <div className="fbg-panel" style={{ display: 'flex' }}>
          {g.isMember
            ? <div className="card gf-novo">
                <div className="fbg-composer-row">
                  <ChatAvatar nome={user?.name} size={38} foto={user?.avatarUrl} />
                  <button type="button" className="input" style={{ flex: 1, textAlign: 'left' }} onClick={() => setCriar(true)}>Publicar no grupo…</button>
                </div>
                {criar && <Folha titulo="Criar post" sub={g.name} fechar={() => { if (!busy) setCriar(false); }}>
                  <PublicarNoGrupo txt={txt} setTxt={setTxt} fotos={fotos} setFotos={setFotos} busy={busy} erro={erro} publicar={publicar} como={como} setComo={setComo} aprovacao={g.requirePostApproval && !staff} />
                </Folha>}
              </div>
            : <div className="card gf-aviso">Entre no grupo para publicar e comentar.</div>}
          {staff && pendentes > 0 && (
            <div className="card gf-pend">
              <span className="gf-pend-ico"><Icone n="clipboard" s={18} w={2} /></span>
              <span><b>Aguardando aprovação</b><small>{pendentes} {pendentes === 1 ? 'publicação' : 'publicações'}</small></span>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => setFolha('pendentes')}>Gerir</button>
            </div>
          )}
          {!staff && aguarda && <div className="card gf-aviso" role="status">A sua publicação aguarda aprovação do administrador.</div>}
          {posts?.length > 3 && <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar nas publicações" aria-label="Pesquisar nas publicações" />}
          <div id="cm-posts-list">
            {posts === null ? <div className="empty" aria-busy="true">A carregar…</div> : posts.length > 0 && !filtrados.length ? <div className="empty"><h3>Nada encontrado</h3></div> : !posts.length ? <div className="empty"><h3>Ainda sem novidades</h3><p>{g.isMember ? 'Seja o primeiro a publicar.' : 'Volte mais tarde.'}</p></div> : filtrados.map((p) => {
              const autor = p.author || p.user || {}, autorId = p.authorId || autor.id;
              const meu = logado && !!user?.id && autorId === user.id;
              return (
                <article key={p.id} className={`card gf-post ${p.pinned ? 'cm-pinned' : ''}`}>
                  {p.pinned && <div className="cm-pin"><Icone n="pin" s={13} w={2} /> Publicação fixada</div>}
                  <header>
                    <ChatAvatar nome={autor.name || 'Membro'} size={38} foto={autor.avatarUrl} />
                    <div>
                      {autorId && !p.publisherName ? <Link href={`/pessoa/${autorId}`}><b>{autor.name || 'Membro'}</b></Link> : <b>{autor.name || 'Membro'}</b>}
                      <small>{timeAgo(p.createdAt)}{g.ownerId && autorId === g.ownerId ? <em>Administrador</em> : null}</small>
                    </div>
                    {(staff || meu) && <button type="button" className="gf-mais" aria-label="Opções da publicação" aria-expanded={opcoes === p.id} onClick={() => setOpcoes(opcoes === p.id ? null : p.id)}>•••</button>}
                  </header>
                  {opcoes === p.id && (
                    <div className="gf-opcoes">
                      {staff && <button className="btn btn-soft btn-sm" type="button" onClick={() => { setOpcoes(null); fixar(p); }}>{p.pinned ? 'Desafixar' : 'Fixar no topo'}</button>}
                      {meu && <button className="btn btn-soft btn-sm" type="button" onClick={() => { setOpcoes(null); setEditPost({ id: p.id, text: p.text || p.content || '' }); }}>Editar</button>}
                      {meu && <button className="btn btn-soft btn-sm" type="button" onClick={() => { setOpcoes(null); apagar(p); }}>Apagar</button>}
                    </div>
                  )}
                  {editPost?.id === p.id
                    ? <div className="gf-txt"><textarea className="input" rows={3} aria-label="Editar publicação" value={editPost.text} onChange={(e) => setEditPost({ id: p.id, text: e.target.value })} /><button type="button" className="btn btn-primary btn-xs" onClick={() => guardarPost(p)}>Guardar</button> <button type="button" className="btn btn-ghost btn-xs" onClick={() => setEditPost(null)}>Cancelar</button></div>
                    : (p.text || p.content) ? <p className="gf-txt">{p.text || p.content}</p> : null}
                  {urls(p).length > 0 && fotosPost(urls(p))}
                  {g.isMember && <div className="gf-acc"><AccoesPost p={p} meu={!!user?.id && autorId === user.id} /></div>}
                </article>
              );
            })}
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
            <p className="u-caption">Criado: {criada} · {g.postCount ?? (posts ? posts.length : 0)} publicações{g.joinApproval ? ' · Entrada com aprovação' : ''}</p>
            <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{g.description || 'Sem descrição.'}</p>
          </div>
          {g.rules && <div className="card" style={{ padding: '14px 16px' }}><h4>Regras</h4><p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{g.rules}</p></div>}
        </div>
      )}
    </div>
  );
}
