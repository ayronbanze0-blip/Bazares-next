'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import CartaoFeed from '@/components/social/CartaoFeed';

// Anúncios da minha loja, com o cartão do feed (announcementCardHtml): reagir, comentar (como dono), partilhar e ⋯ Editar/Apagar.
export default function AnunciosView() {
  const [lista, setLista] = useState(null), [loja, setLoja] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const b = (await request('GET', '/bazars/me'))?.data;
        const l = b?.bazar || (b?.bazars || [])[0] || b;
        if (!l?.id) return setLista([]);
        setLoja(l);
        setLista((await request('GET', `/bazars/${encodeURIComponent(l.id)}/announcements`, { params: { limit: 30 } }))?.data?.announcements || []);
      } catch (e) { setErro(e?.message || 'Não foi possível carregar os anúncios.'); setLista([]); }
    })();
  }, []);
  if (lista === null) return <div className="empty" aria-busy="true">A carregar…</div>;
  return (
    <>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {!lista.length ? <div className="empty"><h3>Sem anúncios</h3><p>Os anúncios que publicar na sua loja aparecem aqui.</p></div> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {lista.map((a) => <CartaoFeed key={a.id} it={{ targetType: 'ANNOUNCEMENT', targetId: a.id, createdAt: a.createdAt, myReaction: a.myReaction, likeCount: a.likeCount ?? a._count?.likes, commentCount: a.commentCount ?? a._count?.comments, shareCount: a.shareCount, announcement: { ...a, bazar: a.bazar || loja } }} />)}
        </div>
      )}
    </>
  );
}
