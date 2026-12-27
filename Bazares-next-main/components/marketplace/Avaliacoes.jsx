import Icone from '@/components/Icone';
import Stars from '@/components/Stars';
import { request } from '@/lib/api';
import { timeAgo } from '@/lib/format';

// Avaliações do produto. No backend só se avalia com uma encomenda entregue (POST /reviews exige orderId),
// por isso todas são "Compra verificada".
export async function carregarAvaliacoes(id) {
  try { return (await request('GET', `/products/${encodeURIComponent(id)}/reviews`, { params: { limit: 10 }, next: { revalidate: 120 } }))?.data || null; }
  catch { return null; }
}

export default function Avaliacoes({ dados }) {
  const lista = dados?.reviews || [];
  const media = Number(dados?.summary?.average || 0), total = Number(dados?.summary?.count || 0);
  if (!total) return <section><h2 className="nx-sec">Avaliações</h2><p className="u-caption">Ainda sem avaliações. Só quem comprou e recebeu o produto pode avaliar.</p></section>;
  return (
    <section>
      <h2 className="nx-sec">Avaliações</h2>
      <p style={{ margin: '0 0 8px' }}><Stars value={media} /> <b>{media.toFixed(1)}</b> <span className="u-caption">({total} {total === 1 ? 'avaliação' : 'avaliações'})</span></p>
      <div style={{ display: 'grid', gap: 10 }}>
        {lista.map((r) => (
          <article key={r.id} className="nx-loja" style={{ display: 'block' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <b>{r.buyer?.name || 'Cliente'}</b><Stars value={r.rating} />
              <span className="nx-verif" title="Avaliação de uma encomenda entregue">✓ Compra verificada</span>
              <span className="u-caption">{timeAgo(r.createdAt)}</span>
            </div>
            {r.comment && <p style={{ margin: '6px 0 0', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{r.comment}</p>}
            {r.recommend === true && <p className="u-caption" style={{ margin: '4px 0 0' }}><Icone n="thumbsUp" s={13} w={2} /> Recomenda</p>}
            {r.recommend === false && <p className="u-caption" style={{ margin: '4px 0 0' }}><Icone n="thumbsDown" s={13} w={2} /> Não recomenda</p>}
            {r.reply && <p className="u-caption" style={{ margin: '6px 0 0', paddingLeft: 10, borderLeft: '3px solid var(--brd)' }}>Resposta da loja: {typeof r.reply === 'string' ? r.reply : r.reply.text || r.reply.body}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
