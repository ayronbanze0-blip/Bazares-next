'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld, timeAgo } from '@/lib/format';

// Anúncios da minha loja (criar e editar texto e fotos).
export default function AnunciosView() {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const b = (await request('GET', '/bazars/me'))?.data;
        const loja = b?.bazar || (b?.bazars || [])[0] || b;
        if (!loja?.id) return setLista([]);
        setLista((await request('GET', `/bazars/${encodeURIComponent(loja.id)}/announcements`, { params: { limit: 30 } }))?.data?.announcements || []);
      } catch (e) { setErro(e?.message || 'Não foi possível carregar os anúncios.'); setLista([]); }
    })();
  }, []);
  if (lista === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  return (
    <>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {!lista.length ? <div className="nx-empty"><h3>Sem anúncios</h3><p>Os anúncios que publicar na sua loja aparecem aqui.</p></div> : (
        <div style={{ display: 'grid', gap: 12 }}>
          {lista.map((a) => {
            const imgs = a.images?.length ? a.images.map((i) => i.url || i) : a.imageUrl ? [a.imageUrl] : [];
            return (
              <article key={a.id} className="nx-loja" style={{ display: 'block' }}>
                {a.title && <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{a.title}</div>}
                <div className="u-caption">{timeAgo(a.createdAt)} · <Link href={`/anuncios/${a.id}/editar`}>Editar</Link></div>
                {(a.body || a.content) && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{a.body || a.content}</p>}
                {imgs[0] && <img src={cld(imgs[0], 700)} alt="" loading="lazy" decoding="async" style={{ width: '100%', borderRadius: 12 }} />}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
