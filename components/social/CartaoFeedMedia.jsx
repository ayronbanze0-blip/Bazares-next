'use client';
// Partes visuais do cartão do feed: galeria de fotos e barra de compra.
import { useRef, useState } from 'react';
import Icone from '@/components/Icone';
import { cld, mt } from '@/lib/format';
import { eServico } from '@/lib/categorias';

export function Carrossel({ imgs, aoAbrir, aoDuplo }) {
  const espera = useRef(null); // um toque abre; dois gostam (como no Instagram)
  const tocarFoto = (e, i) => {
    e.stopPropagation();
    if (espera.current) { clearTimeout(espera.current); espera.current = null; aoDuplo?.(); return; }
    espera.current = setTimeout(() => { espera.current = null; aoAbrir(i); }, 260);
  };
  const faixa = useRef(null), [ativa, setAtiva] = useState(0), [razao, setRazao] = useState({});
  const unica = imgs.length === 1;
  const quadro = (u, i) => (
    <div className="fc-img-frame" key={u + i} style={unica && razao[u] ? { aspectRatio: razao[u] } : undefined}>
      <div className="fc-img-bg" style={{ backgroundImage: `url('${cld(u, 120)}')` }} />
      <img decoding="async" src={cld(u, 800)} alt="" loading="lazy" className="fc-img-fg" onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setRazao((o) => ({ ...o, [u]: Math.max(0.8, Math.min(1.91, w / h)).toFixed(3) })); }} onClick={(e) => tocarFoto(e, i)} />
    </div>
  );
  if (unica) return <div className="fc-gal-main">{quadro(imgs[0], 0)}</div>;
  return (
    <>
      <div className="fc-gal-main"><div className="fc-carousel-track" ref={faixa} onScroll={(e) => { const t = e.currentTarget; setAtiva(Math.round(t.scrollLeft / (t.clientWidth || 1))); }}>{imgs.map(quadro)}</div></div>
      <div className="fc-gal-thumbs">{imgs.map((u, i) => <button key={u + i} type="button" className={`fc-gal-thumb${i === ativa ? ' on' : ''}`} aria-label={`Foto ${i + 1} de ${imgs.length}`} onClick={(e) => { e.stopPropagation(); faixa.current?.scrollTo({ left: i * faixa.current.clientWidth, behavior: 'smooth' }); setAtiva(i); }}><img src={cld(u, 160)} alt="" loading="lazy" decoding="async" /></button>)}</div>
    </>
  );
}

export const BarraCompra = ({ p, baixo, ir }) => p ? (
  <div className={`fc-buy-bar${baixo ? ' fc-buy-bar--under' : ''}`} onClick={(e) => e.stopPropagation()}>
    {baixo ? <div className="fcb-info">{p.name ? <span className="fcb-name">{p.name}</span> : null}<span className="fc-buy-price">{mt(p.price)}</span></div> : <span className="fc-buy-price">{mt(p.price)}</span>}
    <button type="button" className="fc-buy-btn" onClick={(e) => { e.stopPropagation(); ir(`/produto/${p.slug || p.id}`); }}><Icone n="cart" s={baixo ? 18 : 20} w={2.4} /><span>{eServico(p.category) ? 'Contratar' : 'Comprar'}</span></button>
  </div>
) : null;

