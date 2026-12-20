'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { cld, timeAgo } from '@/lib/format';
import BotaoGosto from './BotaoGosto';
import ConteudoPost from './ConteudoPost';
import ErrorBoundary from '@/components/ErrorBoundary';

const Comentarios = dynamic(() => import('./Comentarios'), { ssr: false });
export default function AnunciosLista({ lista }) {
  const [aberto, setAberto] = useState(null);
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {lista.map((a) => {
        const imgs = a.images?.length ? a.images.map((i) => i.url || i) : a.imageUrl ? [a.imageUrl] : [];
        return (
          <article key={a.id} className="nx-loja nx-feed-item" style={{ display: 'block' }}>
            {a.title && <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{a.title}</div>}
            <div className="u-caption">{timeAgo(a.createdAt)}</div>
            <ConteudoPost c={a} semImagens={!imgs.length} />
            {imgs[0] && <img src={cld(imgs[0], 700)} alt="" loading="lazy" decoding="async" style={{ width: '100%', borderRadius: 12 }} />}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}><BotaoGosto tipo="ANNOUNCEMENT" id={a.id} item={a} /><button type="button" className="btn btn-outline" onClick={() => setAberto(a.id)}>Comentários{a.commentCount > 0 ? ` (${a.commentCount})` : ''}</button></div>
          </article>
        );
      })}
      {aberto && <ErrorBoundary nome="comentarios" compacto><Comentarios tipo="ANNOUNCEMENT" id={aberto} fechar={() => setAberto(null)} /></ErrorBoundary>}
    </div>
  );
}
