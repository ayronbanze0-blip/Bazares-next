'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import CartaoFeed from './CartaoFeed';

// Cartões completos do feed na página da hashtag (htPostCardHtml). O servidor manda a lista anónima; com sessão volta a pedir
// para as reacções virem assinaladas.
const paraFeed = (it) => (it.targetType === 'POST' && it.post ? { ...it, announcement: it.post } : it);

export default function HashtagFeed({ tag, inicial }) {
  const { logado } = useSession();
  const [itens, setItens] = useState(inicial), [versao, setVersao] = useState(0);
  useEffect(() => {
    if (!logado) return;
    request('GET', `/feed/hashtag/${encodeURIComponent(tag)}`, { params: { limit: 30 } })
      .then((r) => { if (r?.data?.posts) { setItens(r.data.posts); setVersao(1); } }).catch(() => {});
  }, [logado, tag]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 560, margin: '0 auto' }}>
      {itens.map((it) => <CartaoFeed key={`${it.targetType}-${it.targetId}-${versao}`} it={paraFeed(it)} />)}
    </div>
  );
}
