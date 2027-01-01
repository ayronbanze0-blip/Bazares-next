'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import { lerBotao, ROTULOS } from '@/lib/botao-anuncio';
import Icone from '@/components/Icone';
import './anuncio-reel.css';

const eVideo = (u) => /\/video\/upload\/|\.(mp4|webm|mov)(\?|$)/i.test(u || '');

// Anúncio em ecrã inteiro entre os Reels, com cartão Sokofy em baixo.
export default function AnuncioReel({ ad, indice, activo, mudo }) {
  const video = useRef(null);
  const [pronto, setPronto] = useState(false);
  const botao = lerBotao(ad.link);
  const nome = ad.advertiserName || 'Anunciante';
  const filme = eVideo(ad.imageUrl);
  const foto = ad.imageUrl && !filme ? cld(ad.imageUrl, 900) : '';
  // O botão ganha cor um instante depois de o anúncio entrar no ecrã.
  useEffect(() => {
    const v = video.current;
    if (!activo) { setPronto(false); v?.pause(); return undefined; }
    v?.play()?.catch(() => {});
    const t = setTimeout(() => setPronto(true), 1500);
    return () => clearTimeout(t);
  }, [activo]);
  return (
    <div className={'reel-slide ar' + (activo ? ' ar-on' : '')} data-i={indice}>
      {filme && <video ref={video} className="ar-media" src={ad.imageUrl} muted={mudo} loop playsInline preload="metadata" />}
      {foto && <><img className="ar-fundo" src={foto} alt="" aria-hidden="true" loading="lazy" /><img className="ar-media" src={foto} alt="" loading="lazy" /></>}
      <div className="ar-cartao">
        <div className="ar-quem">
          <span className="ar-inicial">{nome.charAt(0).toUpperCase()}</span>
          <div><b>{nome}</b><small>Patrocinado</small></div>
        </div>
        <strong>{ad.title}</strong>
        <p>{ad.text}</p>
        <a className={'ar-cta' + (pronto ? ' ar-cta--cor' : '')} href={botao.url} target="_blank" rel="noopener noreferrer sponsored"
          onClick={() => { request('POST', `/ads/${ad.id}/click`, { body: { token: ad.token } }).catch(() => {}); }}>
          {ROTULOS[ad.botao] || botao.rotulo}<Icone n="arrowUpRight" s={18} w={2.4} />
        </a>
      </div>
    </div>
  );
}
