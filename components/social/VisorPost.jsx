'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cld } from '@/lib/format';
import { guardarFoto } from '@/lib/partilhar';
import { useCamada } from '@/lib/use-camada';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';

// Publicação em ecrã inteiro ao tocar numa foto do feed (openFeedPostViewer): a foto e, por baixo, o mesmo cabeçalho,
// reacções e legenda do cartão — passados como `children`, com o mesmo estado, para os dois andarem a par.
const desfocada = (u) => (/res\.cloudinary\.com/.test(u) && u.includes('/upload/') ? u.replace('/upload/', '/upload/w_96,e_blur:1000,q_auto:eco,f_auto,c_fill/') : null);

export default function VisorPost({ imagens, inicio = 0, fechar, children }) {
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  return montado ? createPortal(<Vista imagens={imagens} inicio={inicio} fechar={fechar}>{children}</Vista>, document.body) : null;
}

function Vista({ imagens, inicio, fechar, children }) {
  const dispensar = useCamada(fechar);
  const [i, setI] = useState(() => Math.min(Math.max(inicio, 0), imagens.length - 1)), [menu, setMenu] = useState(false);
  const faixa = useRef(null);
  const ir = (n) => { const t = faixa.current; if (t) t.scrollTo({ left: Math.max(0, Math.min(imagens.length - 1, n)) * t.clientWidth, behavior: 'smooth' }); };
  useEffect(() => { const t = faixa.current; if (t) t.scrollLeft = i * t.clientWidth; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (imagens.length < 2) return undefined;
    const tecla = (e) => { if (e.key === 'ArrowLeft') ir(i - 1); else if (e.key === 'ArrowRight') ir(i + 1); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  });
  const pre = desfocada(String(imagens[i]));
  return (
    <div className={`post-viewer${pre ? ' pv-bg-pre' : ''}`} role="dialog" aria-modal="true" aria-label="Publicação" style={{ '--pv-bg': `url("${String(pre || imagens[i]).replace(/"/g, '%22')}")` }} onClick={(e) => e.stopPropagation()}>
      <div className="pv-topbar">
        <button type="button" className="pv-icon-btn pv-close" aria-label="Fechar" onClick={dispensar}><Icone n="close" s={19} w={2.2} /></button>
        <button type="button" className="pv-icon-btn pv-more" aria-label="Mais opções" onClick={() => setMenu(true)}><Icone n="more" s={18} w={2} /></button>
      </div>
      <div className="pv-stage">
        <div className="pv-track" ref={faixa} onScroll={(e) => { const t = e.currentTarget, n = Math.round(t.scrollLeft / (t.clientWidth || 1)); if (n !== i) setI(n); }}>
          {imagens.map((u, n) => <div className="pv-slide" key={u + n}><img src={cld(u, 1600)} alt="" loading="lazy" decoding="async" /></div>)}
        </div>
        {imagens.length > 1 && <div className="pv-count">{i + 1}/{imagens.length}</div>}
      </div>
      <div className="pv-info"><span className="pv-grip" aria-hidden="true" />{children}</div>
      {menu && (
        <Camada rotulo="Opções da foto" fechar={() => setMenu(false)}>
          <div className="u-flex-col-g9"><button type="button" className="btn btn-ghost btn-block" onClick={() => { setMenu(false); guardarFoto(imagens[i]); }}><Icone n="download" s={17} w={2} /> Descarregar foto</button></div>
        </Camada>
      )}
    </div>
  );
}
