'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { timeAgo } from '@/lib/format';
import { SkLista } from '@/components/Skeleton';
import { perguntar } from '@/lib/camadas';
import Camada from '@/components/ui/Camada';

// Comentários completos de qualquer conteúdo: lista, comentar, RESPONDER (parentId), gostar de comentários, ver mais respostas,
// apagar os próprios. Endpoints do vanilla: /feed/:tipo/:id/comments, /feed/comments/:id/{like,replies}, DELETE /feed/comments/:id.
function Linha({ c, resposta, aResponder, aGostar, aApagar, user, logado, ocultas, verMais }) {
  const nome = c.user?.name || c.author?.name || 'Utilizador';
  const meu = user?.id && (c.user?.id === user.id || c.userId === user.id);
  return (
    <div style={{ padding: '6px 0' }}>
      <b style={{ fontSize: 13 }}>{nome}</b> <span className="u-caption">{timeAgo(c.createdAt)}</span>
      <div style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{c.text || c.content}</div>
      <div style={{ display: 'flex', gap: 14 }}>
        <button type="button" className="nx-link" onClick={() => aGostar(c)} aria-pressed={!!c.likedByMe} aria-label="Gostar do comentário">{c.likedByMe ? '♥' : '♡'} {c.likeCount > 0 ? c.likeCount : ''}</button>
        {logado && <button type="button" className="nx-link" onClick={() => aResponder(c, nome)}>Responder</button>}
        {meu && <button type="button" className="nx-link" onClick={() => aApagar(c, resposta)}>Apagar</button>}
      </div>
      {ocultas > 0 && <button type="button" className="nx-link" onClick={verMais}>Ver mais {ocultas} {ocultas === 1 ? 'resposta' : 'respostas'}</button>}
    </div>
  );
}

export default function Comentarios({ tipo, id, aoMudarTotal, fechar }) {
  const { logado, user } = useSession();
  const [lista, setLista] = useState(null);
  const [txt, setTxt] = useState('');
  const [resp, setResp] = useState(null); // { id, nome }
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const base = `/feed/${tipo}/${encodeURIComponent(id)}/comments`;
  const campo = useRef(null);

  const ler = useCallback(() => request('GET', base, { params: { limit: 30 } }).then((x) => setLista(x?.data?.comments || [])).catch((e) => { setErro(e?.message || 'Não foi possível carregar.'); setLista((l) => l || []); }), [base]);
  useEffect(() => { ler(); }, [ler]);
  useEffect(() => { if (lista) aoMudarTotal?.(lista.reduce((s, c) => s + 1 + (c.replyCount || 0), 0)); }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps

  const actualizar = (cid, f) => setLista((l) => (l || []).map((c) => (c.id === cid ? f(c) : { ...c, replies: (c.replies || []).map((r) => (r.id === cid ? f(r) : r)) })));

  async function gostar(c) {
    if (!logado) return setErro('Entre para participar.');
    const antes = { likedByMe: !!c.likedByMe, likeCount: c.likeCount || 0 };
    actualizar(c.id, (x) => ({ ...x, likedByMe: !antes.likedByMe, likeCount: Math.max(0, antes.likeCount + (antes.likedByMe ? -1 : 1)) }));
    try { const d = (await request('POST', `/feed/comments/${encodeURIComponent(c.id)}/like`, { body: {} }))?.data || {}; actualizar(c.id, (x) => ({ ...x, likedByMe: d.liked ?? x.likedByMe, likeCount: d.likeCount ?? x.likeCount })); }
    catch { actualizar(c.id, (x) => ({ ...x, ...antes })); }
  }
  async function verMais(c) {
    try { const r = (await request('GET', `/feed/comments/${encodeURIComponent(c.id)}/replies`, { params: { limit: 50 } }))?.data?.replies || []; actualizar(c.id, (x) => ({ ...x, replies: r, replyCount: r.length })); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar as respostas.'); }
  }
  async function apagar(c) {
    if (!await perguntar('Apagar este comentário?')) return;
    try { await request('DELETE', `/feed/comments/${encodeURIComponent(c.id)}`); await ler(); } catch (e) { setErro(e?.message || 'Não foi possível apagar.'); }
  }
  async function enviar(e) {
    e.preventDefault();
    const text = txt.trim();
    if (!text || busy) return;
    if (!logado) return setErro('Entre para participar.');
    setBusy(true); setErro('');
    try { await request('POST', base, { body: resp ? { text, parentId: resp.id } : { text } }); setTxt(''); setResp(null); await ler(); }
    catch (er) { setErro(er?.message || 'Não foi possível comentar.'); } // o texto fica no campo: nada se perde
    setBusy(false);
  }
  const comum = { aGostar: gostar, aApagar: apagar, user, logado };
  // Respostas respondem sempre ao comentário-raiz (como o vanilla): parentId = raiz.
  const responder = (raiz) => (c, nome) => { setResp({ id: raiz.id, nome }); campo.current?.focus(); };

  return (
    <Camada variante="sheet" titulo="Comentários" fechar={fechar}>
      <div style={{ margin: '0 0 8px' }}>
        {lista === null ? <SkLista n={3} /> : !lista.length ? <p className="u-caption">Ainda sem comentários.</p> : lista.map((c) => {
          const rs = c.replies || [];
          return (
            <div key={c.id}>
              <Linha c={c} {...comum} aResponder={responder(c)} ocultas={Math.max(0, (c.replyCount || 0) - rs.length)} verMais={() => verMais(c)} />
              {rs.length > 0 && <div className="nx-resp">{rs.map((r) => <Linha key={r.id} c={r} resposta {...comum} aResponder={responder(c)} />)}</div>}
            </div>
          );
        })}
      </div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {resp && <p className="u-caption" style={{ display: 'flex', justifyContent: 'space-between', margin: '0 0 6px' }}><span>A responder a <b>{resp.nome}</b></span><button type="button" className="nx-link" onClick={() => setResp(null)}>Cancelar</button></p>}
      <form onSubmit={enviar} style={{ display: 'flex', gap: 8 }}>
        <input ref={campo} className="input" style={{ flex: 1, minWidth: 0 }} maxLength={500} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={resp ? `Responder a ${resp.nome}…` : 'Escreva um comentário'} aria-label="Comentário" />
        <button className="btn btn-primary" type="submit" disabled={busy || !txt.trim()}>Enviar</button>
      </form>
    </Camada>
  );
}
