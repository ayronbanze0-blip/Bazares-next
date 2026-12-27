'use client';
import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { timeAgo } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { ChatAvatar } from '@/components/social/chat-ui';
import TextoRico from '@/components/social/TextoRico';
import Icone from '@/components/Icone';

const Comentarios = dynamic(() => import('@/components/social/Comentarios'), { ssr: false });

// Secção "Comentários" da ficha do produto (loadComments do vanilla): 3 comentários e a folha completa.
export default function ComentariosProduto({ productId, sellerId }) {
  const { logado, user } = useSession();
  const [lista, setLista] = useState(null), [aberto, setAberto] = useState(false);
  const ler = useCallback(() => request('GET', `/feed/PRODUCT/${encodeURIComponent(productId)}/comments`, { params: { limit: 3 } })
    .then((r) => setLista((r?.data?.comments || []).slice(0, 3))).catch(() => setLista(null)), [productId]);
  const [total, setTotal] = useState(0);
  useEffect(() => { ler(); }, [ler]);
  useEffect(() => { if (lista) setTotal((t) => Math.max(t, lista.reduce((s, c) => s + 1 + (c.replyCount || 0), 0))); }, [lista]);
  if (lista === null) return null;
  const dono = !!user && (user.role === 'ADMIN' || user.id === sellerId);
  async function gostar(c) {
    if (!logado) return window.location.assign(`/entrar?next=${encodeURIComponent(window.location.pathname)}`);
    const por = (liked, n) => setLista((l) => l.map((x) => (x.id === c.id ? { ...x, likedByMe: liked, likeCount: n } : x)));
    const era = !!c.likedByMe, n = c.likeCount || 0;
    por(!era, Math.max(0, n + (era ? -1 : 1)));
    try { const d = (await request('POST', `/feed/comments/${encodeURIComponent(c.id)}/like`, { body: {} }))?.data || {}; por(d.liked ?? !era, d.likeCount ?? n); }
    catch (e) { por(era, n); avisar(e?.message || 'Não foi possível gostar.', 'err'); }
  }
  return (
    <div id="comments-wrap">
      <div className="sh" style={{ marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 className="u-m0">Comentários <span style={{ color: 'var(--t4)', fontWeight: 400 }}>({total})</span></h2>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => setAberto(true)}>{total ? 'Ver todos' : 'Comentar'}</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
        {lista.length ? lista.map((c) => (
          <div key={c.id} className="cmt-row">
            <div className="cmt-avatar"><ChatAvatar nome={c.user?.name} size={36} foto={c.user?.avatarUrl} /></div>
            <div className="cmt-body">
              <div className="cmt-bubble">
                <div className="cmt-name-line"><span className="cmt-name">{c.user?.name || 'Utilizador'}</span></div>
                <p className="cmt-text" style={{ whiteSpace: 'pre-wrap' }}><TextoRico texto={c.text || c.content} />{c.editedAt && <span className="u-caption"> (editado)</span>}</p>
              </div>
              <div className="cmt-meta">
                <span>{c.createdAt ? timeAgo(c.createdAt) : ''}</span>
                <button type="button" onClick={() => setAberto(true)}>{c.replyCount ? `Ver respostas (${c.replyCount})` : 'Responder'}</button>
              </div>
            </div>
            <button type="button" className={`cmt-like${c.likedByMe ? ' liked' : ''}`} aria-pressed={!!c.likedByMe} aria-label="Gostar do comentário" onClick={() => gostar(c)}>
              <Icone n="heart" s={15} w={2} fill={c.likedByMe ? 'currentColor' : 'none'} /><span>{c.likeCount || ''}</span>
            </button>
          </div>
        )) : <p style={{ fontSize: 13, color: 'var(--t4)', padding: '6px 0' }}>Seja o primeiro a comentar.</p>}
      </div>
      {aberto && <Comentarios tipo="PRODUCT" id={productId} dono={dono} aoMudarTotal={setTotal} fechar={() => { setAberto(false); ler(); }} />}
    </div>
  );
}
