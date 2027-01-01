'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import { useSession } from '@/lib/session';
import { lerBotao, ROTULOS } from '@/lib/botao-anuncio';

// O anúncio guarda o media num só campo: distingue-se o vídeo pelo endereço.
const eVideo = (u) => /\/video\/upload\/|\.(mp4|webm|mov)(\?|$)/i.test(u || '');

// O mesmo cartão no feed, no Explorar e na pré-visualização em /ads. Sem "link" não há clique (pré-visualização).
export function CartaoAnuncio({ ad, link, aoVer }) {
  const botao = lerBotao(link || ad.link);
  const rotulo = ROTULOS[ad.botao] || botao.rotulo;
  return (
    <div className="sv-ad">
      <span className="sv-tag">Patrocinado</span>
      {ad.advertiserName && <small>{ad.advertiserName}</small>}
      <strong>{ad.title}</strong>
      <span>{ad.text}</span>
      {ad.imageUrl && (eVideo(ad.imageUrl)
        ? <video className="sv-img sv-video" src={ad.imageUrl} autoPlay muted loop playsInline controls preload="metadata" />
        : <img className="sv-img" src={ad.imageUrl.startsWith('blob:') ? ad.imageUrl : cld(ad.imageUrl, 800)} alt="" loading="lazy" />)}
      {link
        ? <a className="btn btn-primary btn-block" href={botao.url} target="_blank" rel="noopener noreferrer sponsored" onClick={aoVer}>{rotulo}</a>
        : <span className="btn btn-primary btn-block" aria-hidden="true">{rotulo}</span>}
    </div>
  );
}

export default function AnuncioPatrocinado() {
  const [ad, setAd] = useState(null);
  const { pronto, user } = useSession();
  const zona = user?.location || '';
  useEffect(() => { if (!pronto) return; request('GET', '/ads/serve', { params: { zone: zona } }).then((r) => setAd(r.data.ad)).catch(() => {}); }, [pronto, zona]);
  if (!ad) return null;
  return (
    <aside className="sv-card sv-ad--topo">
      <CartaoAnuncio ad={ad} link={ad.link} aoVer={() => { request('POST', `/ads/${ad.id}/click`, { body: { token: ad.token } }).catch(() => {}); }} />
    </aside>
  );
}
