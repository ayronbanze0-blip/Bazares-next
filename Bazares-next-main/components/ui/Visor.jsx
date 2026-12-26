'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icone from '@/components/Icone';
import { cld } from '@/lib/format';
import { bloquear, libertar } from '@/lib/scroll-lock';
import { empilhar, retirar, eTopo } from '@/lib/camadas';
import { registarVoltar } from '@/lib/voltar';

// Visor de fotos em ecrã inteiro: deslizar entre fotos, duplo toque para ampliar, deslizar para baixo ou "voltar" para fechar.
export default function Visor({ imagens, inicio = 0, nome = '', fechar }) {
  const id = useId(), [montado, setMontado] = useState(false), [i, setI] = useState(inicio), [zoom, setZoom] = useState(false);
  const faixa = useRef(null), raiz = useRef(null), toque = useRef(null), ultimo = useRef(0), sair = useRef(fechar);
  sair.current = fechar;
  useEffect(() => setMontado(true), []);
  useEffect(() => {
    if (!montado) return undefined;
    empilhar(id); bloquear();
    const tirar = registarVoltar(() => sair.current?.());
    const f = faixa.current; if (f) f.scrollLeft = f.clientWidth * inicio;
    const tecla = (e) => { if (e.key === 'Escape' && eTopo(id)) sair.current?.(); };
    document.addEventListener('keydown', tecla); raiz.current?.focus();
    return () => { document.removeEventListener('keydown', tecla); tirar(true); retirar(id); libertar(); };
  }, [montado, id, inicio]);
  if (!montado) return null;

  const rolar = (e) => { const f = e.currentTarget, k = Math.round(f.scrollLeft / f.clientWidth); if (k !== i) { setI(k); setZoom(false); } };
  const ini = (e) => { const t = e.touches[0]; toque.current = e.touches.length === 1 && !zoom ? { x: t.clientX, y: t.clientY, dy: 0 } : null; };
  const mov = (e) => {
    const a = toque.current; if (!a) return;
    const dx = e.touches[0].clientX - a.x, dy = e.touches[0].clientY - a.y;
    a.dy = dy > 0 && dy > Math.abs(dx) * 1.5 ? dy : 0;
    if (raiz.current) raiz.current.style.transform = a.dy ? `translateY(${a.dy}px)` : '';
  };
  const fim = () => { const a = toque.current; toque.current = null; if (raiz.current) raiz.current.style.transform = ''; if (a && a.dy > 110) sair.current?.(); };
  const tocar = () => { const agora = Date.now(); if (agora - ultimo.current < 300) { setZoom((z) => !z); ultimo.current = 0; } else ultimo.current = agora; };

  return createPortal(
    <div className="visor" ref={raiz} data-ecra-inteiro="" role="dialog" aria-modal="true" aria-label={nome || 'Fotos'} tabIndex={-1}>
      <div className="visor-topo"><span>{imagens.length > 1 ? `${i + 1} / ${imagens.length}` : ''}</span><button type="button" onClick={() => sair.current?.()} aria-label="Fechar"><Icone n="close" s={22} w={2} /></button></div>
      <div className={`visor-faixa${zoom ? ' zoom' : ''}`} ref={faixa} onScroll={rolar} onTouchStart={ini} onTouchMove={mov} onTouchEnd={fim} onTouchCancel={fim}>
        {imagens.map((u, k) => (
          <div key={k} className={`visor-slide${zoom && k === i ? ' on' : ''}`} onClick={tocar}>
            {Math.abs(k - i) <= 1 && <img src={cld(u, zoom && k === i ? 2048 : 1080)} alt={nome} draggable={false} />}
          </div>
        ))}
      </div>
    </div>, document.body);
}
