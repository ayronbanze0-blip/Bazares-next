'use client';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { subscrever, instantaneo, instantaneoServidor, dispensar } from '@/lib/avisos';

// Toasts com o visual do vanilla (.toast / .t-ico / .t-msg / .t-close de styles/vanilla/shared.css), numa região #toast-root.
const IC = {
  ok: <polyline points="20 6 9 17 4 12" />,
  err: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
  warn: <><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></>,
  info: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></>,
};
const Svg = ({ children, w = 2.5 }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;

function Aviso({ t }) {
  const timer = useRef(0), resto = useRef(t.dur), inicio = useRef(0), pausado = useRef(false), arr = useRef({ x0: null, dx: 0, on: false }), el = useRef(null);
  const armar = () => { clearTimeout(timer.current); inicio.current = Date.now(); timer.current = setTimeout(() => dispensar(t.id), resto.current); };
  const pausar = () => { if (pausado.current || t.saida != null || t.progresso != null) return; pausado.current = true; clearTimeout(timer.current); resto.current = Math.max(1200, resto.current - (Date.now() - inicio.current)); };
  const retomar = () => { if (!pausado.current || t.saida != null) return; pausado.current = false; armar(); };
  useEffect(() => { if (t.progresso != null) return undefined; resto.current = t.dur; if (!pausado.current) armar(); return () => clearTimeout(timer.current); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [t.reinicio, t.progresso]);
  useEffect(() => { if (t.pulso && el.current) { el.current.classList.remove('t-bump'); void el.current.offsetWidth; el.current.classList.add('t-bump'); } }, [t.pulso]);

  // Deslizar na horizontal para dispensar mais depressa (>70 px).
  const ini = (e) => { arr.current = { x0: e.touches[0].clientX, dx: 0, on: true }; if (el.current) el.current.style.transition = 'none'; pausar(); };
  const mov = (e) => { const a = arr.current; if (!a.on) return; a.dx = e.touches[0].clientX - a.x0; if (el.current) { el.current.style.transform = `translateX(${a.dx}px)`; el.current.style.opacity = String(Math.max(1 - Math.abs(a.dx) / 140, 0.15)); } };
  const fim = () => {
    const a = arr.current; if (!a.on) return; a.on = false;
    if (Math.abs(a.dx) > 70) { dispensar(t.id, a.dx); return; }
    if (el.current) { el.current.style.transition = ''; el.current.style.transform = ''; el.current.style.opacity = ''; }
    retomar();
  };
  const prog = t.progresso != null;
  const estilo = t.saida != null && t.deslize ? { '--tx': t.saida > 0 ? '120%' : '-120%', animation: 'toastSwipeOut .22s ease forwards' } : undefined;
  return (
    <div ref={el} className={`toast t-${t.tipo} toast-el${prog ? ' toast-progress' : ''}${t.saida != null && !t.deslize ? ' leaving' : ''}`} style={estilo}
      role={t.tipo === 'err' || t.tipo === 'warn' ? 'alert' : 'status'}
      onTouchStart={ini} onTouchMove={mov} onTouchEnd={fim} onTouchCancel={fim}
      onMouseEnter={pausar} onMouseLeave={retomar} onFocus={pausar} onBlur={retomar}
      onClick={(e) => { if (!prog && !arr.current.on && Math.abs(arr.current.dx) < 4 && !e.target.closest('.t-close, .t-action')) dispensar(t.id); }}>
      {prog ? (
        <div className="toast-progress-inner">
          <span className="t-msg tp-label">{t.texto}</span>
          <div className="bz-progress tp-bar"><div className={`bz-progress-bar${t.tipo === 'err' ? ' bz-progress-bar--err' : ''}`} style={{ width: `${t.progresso}%` }} /></div>
        </div>
      ) : (
        <>
          <span className="t-ico"><Svg>{IC[t.tipo]}</Svg></span>
          <span className="t-msg">{t.texto}{t.conta > 1 ? <span className="t-count">×{t.conta}</span> : null}</span>
          {t.acao?.rotulo ? <button type="button" className="t-action" onClick={(e) => { e.stopPropagation(); dispensar(t.id); try { t.acao.aoClicar?.(); } catch (er) { console.error(er); } }}>{t.acao.rotulo}</button> : null}
          <button type="button" className="t-close" aria-label="Fechar" onClick={(e) => { e.stopPropagation(); dispensar(t.id); }}><Svg w={3}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Svg></button>
        </>
      )}
    </div>
  );
}

export default function Avisos() {
  const lista = useSyncExternalStore(subscrever, instantaneo, instantaneoServidor);
  return <div id="toast-root" role="region" aria-live="polite" aria-label="Notificações">{lista.map((t) => <Aviso key={t.id} t={t} />)}</div>;
}
