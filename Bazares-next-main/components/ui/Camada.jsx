'use client';
import { tocar } from '@/lib/sfx';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import Icone from '@/components/Icone';
import { bloquear, libertar } from '@/lib/scroll-lock';
import { empilhar, retirar, eTopo } from '@/lib/camadas';

// Superfície flutuante com a identidade do vanilla (porta de Bazares.Modal, app.js): mesmas classes de legacy.css.
//   variante: 'sheet' (sobe do fundo, com puxador e cabeçalho fixo) · 'peek' (abre a ~42 % e expande) ·
//             'drawer-left' | 'drawer-right' (gaveta) · 'dialog' (centrado) · 'alert' (confirmações, .dlg)
// Faz o que o vanilla fazia: fundo escurecido, Esc fecha só a camada de cima, Tab preso dentro, foco devolvido ao fechar,
// scroll da página bloqueado (contador partilhado) e arrastar o puxador para fechar. Fecha ao mudar de rota.
const FOCAVEIS = 'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
const visiveis = (el) => [...el.querySelectorAll(FOCAVEIS)].filter((x) => x.offsetParent !== null);

export default function Camada({ variante = 'sheet', fechar, titulo, sub, rodape, grande = false, rotulo, children }) {
  const id = useId(), tid = `cam-t${id}`;
  const [montado, setMontado] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const painel = useRef(null), corpo = useRef(null), sair = useRef(fechar);
  sair.current = fechar;
  const pathname = usePathname(), rota0 = useRef(pathname);
  useEffect(() => setMontado(true), []);

  useEffect(() => { // fecha ao navegar (o vanilla fazia-o com bz:spa-leave)
    if (rota0.current !== pathname) { rota0.current = pathname; sair.current?.(); }
  }, [pathname]);

  useEffect(() => {
    if (!montado) return undefined;
    const antes = document.activeElement;
    empilhar(id); bloquear(); tocar('pop');
    const p = painel.current;
    if (p) { const f = (corpo.current && visiveis(corpo.current)[0]) || visiveis(p)[0]; if (f) f.focus(); else { p.setAttribute('tabindex', '-1'); p.focus(); } } // prefere o 1.º campo do conteúdo ao botão fechar
    const tecla = (e) => {
      if (!eTopo(id)) return;
      if (e.key === 'Escape') { e.stopPropagation(); sair.current?.(); return; }
      if (e.key !== 'Tab' || !painel.current) return;
      const it = visiveis(painel.current);
      if (!it.length) { e.preventDefault(); return; }
      const a = it[0], z = it[it.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('keydown', tecla);
      retirar(id); libertar(); tocar('close');
      if (antes && document.contains(antes)) antes.focus?.(); // só se ainda existir (pode ter sido apagado)
    };
  }, [montado, id]);

  // Sombras do corpo (só quando há mais para rolar / já rolou) — classes do vanilla `.mdl--more-below` e `.mdl--scrolled`.
  const sincronizar = () => {
    const c = corpo.current, p = painel.current; if (!c || !p) return;
    p.classList.toggle('mdl--more-below', c.scrollHeight - c.scrollTop - c.clientHeight > 4);
    p.classList.toggle('mdl--scrolled', c.scrollTop > 4);
  };
  useEffect(() => {
    if (!montado) return undefined;
    const ro = typeof ResizeObserver !== 'undefined' && corpo.current ? new ResizeObserver(sincronizar) : null;
    if (ro) ro.observe(corpo.current);
    return () => ro?.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [montado]);
  useEffect(() => { if (montado) sincronizar(); }); // conteúdo novo pode mudar a altura: remede a cada render (barato, só lê medidas)

  // Arrastar o puxador: >90 px ou velocidade alta fecha; em 'peek', puxar para cima expande.
  const arr = useRef({ y0: null, y: 0, t: 0, v: 0 });
  const peek = variante === 'peek' && !expandido;
  const ini = (e) => { const y = e.touches[0].clientY; arr.current = { y0: y, y, t: Date.now(), v: 0 }; if (painel.current) painel.current.style.transition = 'none'; };
  const mov = (e) => {
    const a = arr.current; if (a.y0 == null) return;
    const y = e.touches[0].clientY, agora = Date.now(); a.v = (y - a.y) / (agora - a.t || 16); a.y = y; a.t = agora;
    const raw = y - a.y0;
    if (painel.current) painel.current.style.transform = `translateY(${peek && raw < 0 ? Math.max(raw, -24) : Math.max(0, raw)}px)`;
  };
  const fim = () => {
    const a = arr.current; if (a.y0 == null) return;
    const raw = a.y - a.y0;
    if (painel.current) { painel.current.style.transition = ''; painel.current.style.transform = ''; }
    a.y0 = null;
    if (peek && (raw < -36 || a.v < -0.5)) { setExpandido(true); return; }
    if (Math.max(0, raw) > 90 || a.v > 0.6) sair.current?.();
  };
  const puxador = <div className="sheet-drag-handle" aria-hidden="true" onTouchStart={ini} onTouchMove={mov} onTouchEnd={fim} onTouchCancel={fim} onClick={peek ? () => setExpandido(true) : undefined} />;

  if (!montado) return null;
  const fundo = (e) => { if (e.target === e.currentTarget) sair.current?.(); };
  const cab = titulo ? <div className="modal-hd"><h3 id={tid}>{titulo}</h3><button type="button" className="modal-x" onClick={() => sair.current?.()} aria-label="Fechar"><Icone n="close" s={18} w={2} /></button></div> : null;
  const aria = { role: variante === 'alert' ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-labelledby': titulo ? tid : undefined, 'aria-label': titulo ? undefined : rotulo, ref: painel };
  const subtitulo = sub ? <p className="u-caption" style={{ margin: '0 0 10px' }}>{sub}</p> : null;
  let no;
  if (variante === 'drawer-left' || variante === 'drawer-right') {
    no = <div className={`drawer-bd ${variante}`} onClick={fundo}><div className="drawer-panel" {...aria}>{cab}{subtitulo}{children}</div></div>;
  } else if (variante === 'dialog') {
    no = <div className="modal-bd" onClick={fundo}><div className={`modal${grande ? ' modal-lg' : ''}`} {...aria}>{cab}{subtitulo}{children}</div></div>;
  } else if (variante === 'alert') {
    no = <div className="modal-bd modal-bd--alert" onClick={fundo}><div className="dlg" {...aria}>{children}</div></div>;
  } else if (variante === 'peek') {
    no = <div className="sheet-bd" onClick={fundo}><div className={`sheet-panel${peek ? ' sheet-panel--peek' : ''}`} {...aria}>{puxador}<div className="sheet-peek-scroll">{cab}{subtitulo}{children}</div>{peek && <div className="sheet-peek-fade" aria-hidden="true" />}</div></div>;
  } else { // sheet
    no = (
      <div className="sheet-bd" onClick={fundo}>
        <div className={`sheet-panel${grande ? ' sheet-panel--lg' : ''}${titulo ? ' mdl' : ''}`} {...aria}>
          {puxador}{cab}
          {titulo ? <div className="mdl-body" ref={corpo} onScroll={sincronizar}>{subtitulo}{children}</div> : children}
          {titulo && rodape ? <div className="mdl-ft">{rodape}</div> : null}
        </div>
      </div>
    );
  }
  return createPortal(no, document.body);
}

// Nomes pelo que SÃO (como Bazares.Dialog / Drawer / Sheet no vanilla).
export const Gaveta = ({ lado = 'left', ...p }) => <Camada variante={lado === 'right' ? 'drawer-right' : 'drawer-left'} {...p} />;
export const FolhaPeek = (p) => <Camada variante="peek" {...p} />;
export const Dialogo = (p) => <Camada variante="dialog" {...p} />;
