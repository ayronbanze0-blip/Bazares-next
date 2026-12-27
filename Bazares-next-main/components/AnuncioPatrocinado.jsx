'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';

// O anúncio guarda o media num só campo: distingue-se o vídeo pelo endereço.
const eVideo = (u) => /\/video\/upload\/|\.(mp4|webm|mov)(\?|$)/i.test(u || '');

// O mesmo cartão no feed, no Explorar e na pré-visualização em /ads. Sem "link" não há clique (pré-visualização).
export function CartaoAnuncio({ ad, link, aoVer }) {
  return (
    <div className="sv-ad">
      <span className="sv-tag">Patrocinado</span>
      <strong>{ad.title}</strong>
      <span>{ad.text}</span>
      {ad.imageUrl && (eVideo(ad.imageUrl)
        ? <video className="sv-img sv-video" src={ad.imageUrl} autoPlay muted loop playsInline controls preload="metadata" />
        : <img className="sv-img" src={ad.imageUrl.startsWith('blob:') ? ad.imageUrl : cld(ad.imageUrl, 800)} alt="" loading="lazy" />)}
      {link
        ? <a className="btn btn-primary btn-block" href={link} target="_blank" rel="noopener noreferrer sponsored" onClick={aoVer}>Ver mais</a>
        : <span className="btn btn-primary btn-block" aria-hidden="true">Ver mais</span>}
    </div>
  );
}

export default function AnuncioPatrocinado() {
  const [ad, setAd] = useState(null);
  useEffect(() => { request('GET', '/ads/serve').then((r) => setAd(r.data.ad)).catch(() => {}); }, []);
  if (!ad) return null;
  return (
    <aside className="sv-card sv-ad--topo">
      <CartaoAnuncio ad={ad} link={ad.link} aoVer={() => { request('POST', `/ads/${ad.id}/click`, { body: {} }).catch(() => {}); }} />
    </aside>
  );
}
