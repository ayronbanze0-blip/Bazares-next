'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cld } from '@/lib/format';
import { bloquear, libertar } from '@/lib/scroll-lock';
import { empilhar, retirar, eTopo } from '@/lib/camadas';
import { registarVoltar } from '@/lib/voltar';
import { haptico } from '@/lib/haptico';
import { guardarFoto, partilharFoto } from '@/lib/partilhar';
import MenuFoto from './MenuFoto';

// Visor de fotos = openImageLightbox do vanilla (classes .bzlb-* de legacy.css): deslizar entre fotos, pinça, duplo toque,
// arrastar para baixo para fechar, toque fora fecha, toque na foto esconde os controlos, premir abre "Guardar / Partilhar",
// setas, pontos (até 10) ou contador, teclado e roda do rato.
const S = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export default function Visor({ imagens, inicio = 0, nome = '', fechar, aoMudar }) {
  const urls = imagens.filter(Boolean), n = urls.length;
  const id = useId(), [montado, setMontado] = useState(false), [menu, setMenu] = useState(null);
  const raiz = useRef(null), palco = useRef(null), pista = useRef(null), fundo = useRef(null), sair = useRef(fechar), mudar = useRef(aoMudar), api = useRef({});
  sair.current = fechar; mudar.current = aoMudar;
  useEffect(() => setMontado(true), []);

  useEffect(() => {
    if (!montado || !n) return undefined;
    const root = raiz.current, stage = palco.current, track = pista.current, bg = fundo.current;
    const slides = [...root.querySelectorAll('.bzlb-slide')];
    const dots = [...root.querySelectorAll('.bzlb-dot')];
    const conta = root.querySelector('.bzlb-count'), ant = root.querySelector('.bzlb-prev'), seg = root.querySelector('.bzlb-next');
    let idx = Math.min(Math.max(inicio || 0, 0), n - 1), s = 1, tx = 0, ty = 0;
    const W = () => stage.clientWidth || window.innerWidth;
    const H = () => stage.clientHeight || window.innerHeight;
    const imgDe = (i) => slides[i]?.querySelector('.bzlb-img');
    const actual = () => imgDe(idx);
    const carregar = (i) => { const im = imgDe(i); if (im && !im.getAttribute('src') && im.dataset.src) im.src = im.dataset.src; };
    const limpar = [];
    slides.forEach((sl) => {
      const im = sl.querySelector('.bzlb-img'), ok = () => sl.classList.add('ready'), falha = () => sl.classList.add('err');
      im.addEventListener('load', ok); im.addEventListener('error', falha);
      if (im.complete && im.naturalWidth) ok();
      limpar.push(() => { im.removeEventListener('load', ok); im.removeEventListener('error', falha); });
    });
    const porPista = (extra, animar) => { track.style.transition = animar ? '' : 'none'; track.style.transform = `translate3d(${-idx * W() + (extra || 0)}px,0,0)`; };
    const porImg = (animar) => {
      const im = actual(); if (!im) return;
      im.style.transition = animar ? '' : 'none';
      im.style.transform = (s === 1 && !tx && !ty) ? '' : `translate3d(${tx}px,${ty}px,0) scale(${s})`;
      root.classList.toggle('bzlb-zoomed', s > 1.02);
    };
    const semZoom = (animar) => { s = 1; tx = 0; ty = 0; porImg(animar); };
    const medida = () => { // tamanho desenhado (object-fit:contain), para limitar o arrasto
      const im = actual(), w = W(), h = H();
      if (!im || !im.naturalWidth) return { dw: w, dh: h, w, h };
      const f = Math.min(w / im.naturalWidth, h / im.naturalHeight);
      return { dw: im.naturalWidth * f, dh: im.naturalHeight * f, w, h };
    };
    const prender = () => {
      const f = medida(), mx = Math.max(0, (f.dw * s - f.w) / 2), my = Math.max(0, (f.dh * s - f.h) / 2);
      tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
    };
    const ampliar = (px, py, ns, base) => { // o ponto debaixo do dedo fica parado
      const r = stage.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const b = base || { s, tx, ty }, ex = (px - cx - b.tx) / b.s, ey = (py - cy - b.ty) / b.s;
      s = Math.max(1, Math.min(5, ns)); tx = px - cx - ex * s; ty = py - cy - ey * s; prender();
    };
    const pintar = () => {
      if (conta) conta.textContent = n > 10 ? `${idx + 1} / ${n}` : '';
      dots.forEach((d, i) => d.classList.toggle('on', i === idx));
      if (ant) ant.hidden = idx === 0;
      if (seg) seg.hidden = idx === n - 1;
    };
    const ir = (i, animar = true) => {
      i = Math.max(0, Math.min(n - 1, i));
      if (i !== idx) { semZoom(false); idx = i; mudar.current?.(idx); }
      carregar(idx - 1); carregar(idx); carregar(idx + 1); porPista(0, animar); pintar();
    };
    api.current = { ir: (d) => ir(idx + d), actual: () => urls[idx] };

    const pts = new Map();
    let modo = null, mexeu = false, ini = { x: 0, y: 0, tx: 0, ty: 0, t: 0 }, pinca = null, ultimo = 0, espera = null, arrasto = 0, longo = null;
    const semLongo = () => { clearTimeout(longo); longo = null; };
    const baixar = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { stage.setPointerCapture(e.pointerId); } catch {}
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      semLongo();
      if (pts.size === 1) {
        ini = { x: e.clientX, y: e.clientY, tx, ty, t: Date.now() }; modo = null; mexeu = false; arrasto = 0;
        if (e.pointerType !== 'mouse') longo = setTimeout(() => { longo = null; mexeu = true; modo = 'none'; haptico(); setMenu({ url: urls[idx] }); }, 550);
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinca = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s, tx, ty }; modo = 'pinch'; mexeu = true; porPista(0, false);
      }
    };
    const mover = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (longo && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 10) semLongo();
      if (modo === 'pinch' && pts.size >= 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        ampliar((a.x + b.x) / 2, (a.y + b.y) / 2, pinca.s * d / pinca.d, pinca); porImg(false); return;
      }
      if (pts.size !== 1) return;
      const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
      if (!modo) {
        if (Math.hypot(dx, dy) < 8) return;
        mexeu = true;
        if (s > 1.02) modo = 'pan';
        else if (Math.abs(dx) > Math.abs(dy)) modo = n > 1 ? 'swipe' : 'none';
        else modo = 'dismiss';
      }
      if (modo === 'pan') { tx = ini.tx + dx; ty = ini.ty + dy; prender(); porImg(false); }
      else if (modo === 'swipe') porPista((idx === 0 && dx > 0) || (idx === n - 1 && dx < 0) ? dx * 0.3 : dx, false);
      else if (modo === 'dismiss') {
        arrasto = dy; const k = Math.min(1, Math.abs(dy) / (H() * 0.45));
        track.style.transition = 'none'; track.style.transform = `translate3d(${-idx * W()}px,${dy}px,0) scale(${1 - k * 0.12})`;
        bg.style.opacity = String(1 - k * 0.85); root.classList.add('bzlb-dragging');
      }
    };
    const largar = (e) => {
      semLongo();
      if (!pts.has(e.pointerId)) return;
      const up = pts.get(e.pointerId); pts.delete(e.pointerId);
      if (modo === 'pinch') {
        if (pts.size < 2) {
          if (s < 1.05) semZoom(true); else { prender(); porImg(true); }
          if (pts.size === 1) { const p = [...pts.values()][0]; ini = { x: p.x, y: p.y, tx, ty, t: Date.now() }; modo = s > 1.02 ? 'pan' : 'none'; } else modo = null;
        }
        return;
      }
      if (pts.size > 0) return;
      const dx = e.clientX - ini.x;
      if (modo === 'swipe') {
        const v = Math.abs(dx) / Math.max(1, Date.now() - ini.t), frente = dx < 0;
        if ((Math.abs(dx) > W() * 0.2 || (v > 0.45 && Math.abs(dx) > 30)) && ((frente && idx < n - 1) || (!frente && idx > 0))) ir(frente ? idx + 1 : idx - 1);
        else porPista(0, true);
      } else if (modo === 'dismiss') {
        root.classList.remove('bzlb-dragging');
        if (Math.abs(arrasto) > H() * 0.16) sair.current?.(); else { porPista(0, true); bg.style.opacity = ''; }
      } else if (modo === 'pan') { prender(); porImg(true); }
      else if (!mexeu && e.type === 'pointerup') { // toque simples: fora da foto fecha; na foto mostra/esconde os controlos
        const f = medida(), r = stage.getBoundingClientRect(), esq = r.left + (r.width - f.dw) / 2 + tx, topo = r.top + (r.height - f.dh) / 2 + ty;
        const dentro = up.x >= esq && up.x <= esq + f.dw * s && up.y >= topo && up.y <= topo + f.dh * s;
        const agora = Date.now();
        if (!dentro && s <= 1.02) sair.current?.();
        else if (agora - ultimo < 300) { clearTimeout(espera); ultimo = 0; if (s > 1.02) semZoom(true); else { ampliar(up.x, up.y, 2.6); porImg(true); } }
        else { ultimo = agora; clearTimeout(espera); espera = setTimeout(() => root.classList.toggle('bzlb-clean'), 260); }
      }
      modo = null;
    };
    const cancelar = (e) => { largar(e); if (!pts.size) { porPista(0, true); porImg(true); bg.style.opacity = ''; root.classList.remove('bzlb-dragging'); } };
    let roda = 0;
    const aoRodar = (e) => {
      e.preventDefault();
      if (e.ctrlKey || n < 2 || s > 1.02) { ampliar(e.clientX, e.clientY, s * Math.exp(-e.deltaY * 0.0018)); porImg(false); return; }
      const agora = Date.now(); if (agora - roda < 380) return;
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(d) < 6) return;
      roda = agora; ir(idx + (d > 0 ? 1 : -1));
    };
    const tecla = (e) => {
      if (!eTopo(id)) return;
      if (e.key === 'Escape') { e.stopPropagation(); sair.current?.(); }
      else if (e.key === 'ArrowLeft') ir(idx - 1);
      else if (e.key === 'ArrowRight') ir(idx + 1);
    };
    const redimensionar = () => { prender(); porPista(0, false); porImg(false); };
    const antes = document.activeElement;
    empilhar(id); bloquear();
    const tirar = registarVoltar(() => sair.current?.());
    stage.addEventListener('pointerdown', baixar); stage.addEventListener('pointermove', mover);
    stage.addEventListener('pointerup', largar); stage.addEventListener('pointercancel', cancelar);
    stage.addEventListener('wheel', aoRodar, { passive: false });
    document.addEventListener('keydown', tecla); window.addEventListener('resize', redimensionar);
    carregar(idx - 1); carregar(idx); carregar(idx + 1); porPista(0, false); pintar();
    root.querySelector('.bzlb-x')?.focus({ preventScroll: true });
    return () => {
      semLongo(); clearTimeout(espera); limpar.forEach((f) => f());
      stage.removeEventListener('pointerdown', baixar); stage.removeEventListener('pointermove', mover);
      stage.removeEventListener('pointerup', largar); stage.removeEventListener('pointercancel', cancelar);
      stage.removeEventListener('wheel', aoRodar);
      document.removeEventListener('keydown', tecla); window.removeEventListener('resize', redimensionar);
      tirar(true); retirar(id); libertar();
      if (antes && document.contains(antes)) antes.focus?.({ preventScroll: true });
    };
  }, [montado, id, n, inicio]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!montado || !n) return null;
  return createPortal(
    <div className="bzlb" ref={raiz} data-ecra-inteiro="" role="dialog" aria-modal="true" aria-label={nome ? `Fotos de ${nome}` : 'Visualizador de fotos'} onClick={(e) => e.stopPropagation()}>
      <div className="bzlb-bg" ref={fundo} />
      <div className="bzlb-stage" ref={palco}>
        <div className="bzlb-track" ref={pista}>
          {urls.map((u, i) => (
            <div key={u + i} className="bzlb-slide">
              <span className="bzlb-spin" aria-hidden="true" /><p className="bzlb-err">Não foi possível carregar esta foto.</p>
              <img className="bzlb-img" alt={`Foto ${i + 1} de ${n}`} decoding="async" draggable={false} src={Math.abs(i - inicio) <= 1 ? cld(u, 1080) : undefined} data-src={cld(u, 1080)} />
            </div>
          ))}
        </div>
      </div>
      <div className="bzlb-top">
        <button type="button" className="bzlb-btn bzlb-x" aria-label="Fechar" onClick={() => sair.current?.()}><svg {...S} strokeWidth="2.2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg></button>
        <span className="bzlb-count" aria-live="polite" />
        <button type="button" className="bzlb-btn bzlb-dl" aria-label="Guardar foto" onClick={() => guardarFoto(api.current.actual?.())}><svg {...S} strokeWidth="2.2"><path d="M12 3v12" /><polyline points="7 11 12 16 17 11" /><path d="M5 21h14" /></svg></button>
      </div>
      {n > 1 && (
        <>
          <button type="button" className="bzlb-btn bzlb-nav bzlb-prev" aria-label="Foto anterior" onClick={() => api.current.ir?.(-1)}><svg {...S} strokeWidth="2.4"><polyline points="15 18 9 12 15 6" /></svg></button>
          <button type="button" className="bzlb-btn bzlb-nav bzlb-next" aria-label="Foto seguinte" onClick={() => api.current.ir?.(1)}><svg {...S} strokeWidth="2.4"><polyline points="9 18 15 12 9 6" /></svg></button>
          {n <= 10 && <div className="bzlb-dots" aria-hidden="true">{urls.map((u, i) => <i key={u + i} className="bzlb-dot" />)}</div>}
        </>
      )}
      {menu && <MenuFoto fechar={() => setMenu(null)} extra={[['image', 'Guardar foto', () => guardarFoto(menu.url)], ['share', 'Partilhar', () => partilharFoto(menu.url)]]} />}
    </div>, document.body);
}
