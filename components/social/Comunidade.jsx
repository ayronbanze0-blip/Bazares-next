'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { plural, timeAgo } from '@/lib/format';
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

  if (g === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  if (g === false) return <div className="nx-empty"><h3>{erro}</h3><Link className="btn btn-primary" href="/comunidades">Ver comunidades</Link></div>;
  return (
    <>
      <p><Link href="/comunidades">‹ Comunidades</Link></p>
      <h1 className="nx-h">{g.name}</h1>
      <p className="nx-sub">{plural(g.memberCount ?? 0, 'membro')}{g.privacy && g.privacy !== 'PUBLIC' ? ' · Privada' : ''}</p>
      {g.description && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{g.description}</p>}
      <p>{g.isMember ? <button className="btn btn-outline" type="button" onClick={sair}>Sair da comunidade</button> : <JoinButton id={g.slug || g.id} membro={false} pedido={!!g.myRequest} aprovacao={!!g.joinApproval} />}</p>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {g.isMember && <form onSubmit={publicar} style={{ display: 'grid', gap: 8, margin: '12px 0' }}><textarea className="input" value={txt} onChange={(e) => setTxt(e.target.value)} rows={3} maxLength={2000} placeholder="Escreva algo para a comunidade" aria-label="Nova publicação" /><button className="btn btn-primary" type="submit" disabled={busy || !txt.trim()}>{busy ? 'A publicar…' : 'Publicar'}</button></form>}
      {g.isMember && <GestaoComunidade g={g} euId={user?.id} aoMudar={carregar} />}
      <h2 className="nx-sec">Publicações</h2>
      {posts === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !posts.length ? <div className="nx-empty"><h3>Ainda sem publicações</h3></div> : (
        <div style={{ display: 'grid', gap: 10 }}>
          {posts.map((p) => (
            <article key={p.id} className="nx-loja" style={{ display: 'block' }}>
              <b>{p.author?.name || p.user?.name || 'Membro'}</b> <span className="u-caption">· {timeAgo(p.createdAt)}{p.pinned ? ' · Fixada' : ''}</span>
              <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{p.text || p.content}</p>
              {g.isMember && ['ADMIN', 'MODERATOR'].includes(funcaoDe(g, user?.id)) && <button className="btn btn-outline" type="button" onClick={() => fixar(p)}>{p.pinned ? 'Desafixar' : 'Fixar no topo'}</button>}
              {logado && (p.authorId === user?.id || p.author?.id === user?.id) && <button className="btn btn-outline" type="button" onClick={() => apagar(p)}>Apagar</button>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
