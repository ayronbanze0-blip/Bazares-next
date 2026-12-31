'use client';
import CartaoFeed from './CartaoFeed';

// Lista de anúncios no formato do feed-card do vanilla. Para publicações de uma pessoa passa `autor` ({ id, name, username, foto }).
export default function AnunciosLista({ lista, autor }) {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {lista.map((a) => <CartaoFeed key={a.id} autor={typeof autor === 'function' ? autor(a) : autor} it={{ targetType: 'ANNOUNCEMENT', targetId: a.id, createdAt: a.createdAt, myReaction: a.myReaction, likeCount: a.likeCount ?? a._count?.likes, commentCount: a.commentCount ?? a._count?.comments, shareCount: a.shareCount, announcement: a }} />)}
    </div>
  );
}
