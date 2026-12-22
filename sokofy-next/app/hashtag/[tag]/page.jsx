import '@/app/styles/vanilla/pages/hashtag__tag.css';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld, timeAgo } from '@/lib/format';
import ProductCard from '@/components/ProductCard';

const limpa = (t) => decodeURIComponent(t || '').replace(/^#/, '').trim().slice(0, 60);
export async function generateMetadata({ params }) {
  const tag = limpa((await params).tag);
  return { title: `#${tag}`, description: `Publicações com #${tag} na Sokofy.`, alternates: { canonical: `/hashtag/${encodeURIComponent(tag)}` } };
}

// Publicação do feed (post/reel/produto/anúncio) — versão de leitura; reagir e comentar chegam com o feed completo (5B).
function Cartao({ it }) {
  if (it.product) return <ProductCard p={it.product} />;
  const c = it.post || it.reel || it.announcement || {};
  const autor = c.author || c.user || it.bazar || c.bazar;
  const img = c.images?.[0]?.url || c.images?.[0] || c.imageUrl || c.thumbnailUrl || c.coverUrl;
  const texto = c.caption || c.content || c.text || c.body || c.title || '';
  return (
    <article className="nx-loja" style={{ display: 'block' }}>
      {autor?.name && <div style={{ fontWeight: 700 }}>{autor.name}{c.createdAt || it.createdAt ? <span className="u-caption"> · {timeAgo(c.createdAt || it.createdAt)}</span> : null}</div>}
      {texto && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{texto}</p>}
      {img && <img src={cld(img, 700)} alt="" loading="lazy" decoding="async" style={{ width: '100%', borderRadius: 12 }} />}
      <div className="u-caption" style={{ marginTop: 6 }}>{it.likeCount || 0} gostos · {it.commentCount || 0} comentários</div>
    </article>
  );
}

export default async function Hashtag({ params }) {
  const tag = limpa((await params).tag);
  let itens = [], total = null, erro = false;
  try { const d = (await request('GET', `/feed/hashtag/${encodeURIComponent(tag)}`, { params: { limit: 30 }, next: { revalidate: 60 } }))?.data; itens = d?.posts || []; total = d?.useCount ?? null; }
  catch { erro = true; }
  return (
    <div className="nx-wrap" style={{ maxWidth: 640 }}>
      <h1 className="nx-h">#{tag}</h1>
      <p className="nx-sub">{erro ? 'Sem novidades por aqui' : `${total ?? itens.length} ${(total ?? itens.length) === 1 ? 'publicação' : 'publicações'}`}</p>
      {itens.length ? <div style={{ display: 'grid', gap: 12 }}>{itens.map((it, k) => <Cartao key={`${it.targetType}-${it.targetId}-${k}`} it={it} />)}</div>
        : <div className="nx-empty"><h3>Ainda sem publicações com #{tag}</h3><p>Seja a primeira pessoa a usar esta hashtag.</p><Link className="btn btn-primary" href="/produtos">Explorar produtos</Link></div>}
    </div>
  );
}
