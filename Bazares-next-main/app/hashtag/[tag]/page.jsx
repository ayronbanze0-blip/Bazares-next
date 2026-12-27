import Link from 'next/link';
import { request } from '@/lib/api';
import HashtagFeed from '@/components/social/HashtagFeed';

const limpa = (t) => decodeURIComponent(t || '').replace(/^#/, '').trim().slice(0, 60);
export async function generateMetadata({ params }) {
  const tag = limpa((await params).tag);
  return { title: `#${tag}`, description: `Publicações com #${tag} na Sokofy.`, alternates: { canonical: `/hashtag/${encodeURIComponent(tag)}` } };
}

export default async function Hashtag({ params }) {
  const tag = limpa((await params).tag);
  let itens = [], total = null, erro = false;
  try { const d = (await request('GET', `/feed/hashtag/${encodeURIComponent(tag)}`, { params: { limit: 30 }, next: { revalidate: 60 } }))?.data; itens = d?.posts || []; total = d?.useCount ?? null; }
  catch { erro = true; }
  return (
    <div className="pg-body hm" style={{ maxWidth: 640 }}>
      <h1 className="nx-h">#{tag}</h1>
      <p className="nx-sub">{erro ? 'Sem novidades por aqui' : `${total ?? itens.length} ${(total ?? itens.length) === 1 ? 'publicação' : 'publicações'}`}</p>
      {itens.length ? <HashtagFeed tag={tag} inicial={itens} />
        : <div className="empty"><h3>Ainda sem publicações com #{tag}</h3><p>Seja a primeira pessoa a usar esta hashtag.</p><Link className="btn btn-primary" href="/produtos">Explorar produtos</Link></div>}
    </div>
  );
}
