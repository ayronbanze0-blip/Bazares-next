'use client';
import { tocar } from '@/lib/sfx';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import Icone from '@/components/Icone';
import { bloquear, libertar } from '@/lib/scroll-lock';
import { empilhar, retirar, eTopo } from '@/lib/camadas';
import { confirmar } from '@/lib/camadas';
import { registarVoltar } from '@/lib/voltar';

// Superfície flutuante com a identidade do vanilla (porta de Bazares.Modal, app.js): mesmas classes de legacy.css.
//   variante: 'sheet' (sobe do fundo, com puxador e cabeçalho fixo) · 'peek' (abre a ~42 % e expande) ·
//             'drawer-left' | 'drawer-right' (gaveta) · 'dialog' (centrado) · 'alert' (confirmações, .dlg)
// Faz o que o vanilla fazia: fundo escurecido, Esc fecha só a camada de cima, Tab preso dentro, foco devolvido ao fechar,
// scroll da página bloqueado (contador partilhado) e arrastar o puxador para fechar. Fecha ao mudar de rota.
const FOCAVEIS = 'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
const visiveis = (el) => [...el.querySelectorAll(FOCAVEIS)].filter((x) => x.offsetParent !== null);

export default function Camada({ variante = 'sheet', fechar, titulo, sub, rodape, grande = false, cheia = false, fecharTudo, rotulo, children }) {
  const id = useId(), tid = `cam-t${id}`;
  const [montado, setMontado] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const painel = useRef(null), corpo = useRef(null), sair = useRef(fechar);
  sair.current = fechar;
  const dispensou = useRef(false); // fechado pela pessoa (e não por uma acção que pode navegar)
  const aFechar = useRef(false), iniciais = useRef(new Map());
  // Formulário com texto por guardar? (pesquisas, caixas e ficheiros não contam)
  // `data-sem-aviso` num antepassado: o texto já fica guardado (ou é só uma conta), não há nada a perder.
  const porGuardar = () => [...iniciais.current].some(([el, v]) => el.isConnected && !el.closest('[data-sem-aviso]') && el.value !== v);
  const lembrar = (e) => { const el = e.target; if (el.matches?.('textarea,input:not([type=search]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])') && painel.current?.contains(el) && !iniciais.current.has(el)) iniciais.current.set(el, el.value); };
  // Saída pela pessoa: confirma se há texto, desliza para fora e só então fecha. Se o dono recusar (ocupado), o painel volta.
  const dispensar = async (destino, sairCom) => {
    if (aFechar.current) return; aFechar.current = true;
    const p = painel.current, mover = (t, tr) => { if (p) { p.style.transition = tr; p.style.transform = t; } };
    if (variante !== 'alert' && porGuardar()) {
      mover('', 'transform .2s ease');
      if (!(await confirmar('O que escreveu vai perder-se.', { titulo: 'Sair sem guardar?', confirmar: 'Sair', cancelar: 'Continuar', perigo: true }))) { aFechar.current = false; return; }
    }
    const fim = () => {
      dispensou.current = true; (sairCom || sair.current)?.();
      setTimeout(() => { dispensou.current = false; aFechar.current = false; mover('', ''); }, 120);
    };
    const para = typeof destino === 'string' ? destino : variante === 'sheet' || variante === 'peek' ? 'translateY(100%)' : variante === 'drawer-left' ? 'translateX(-100%)' : variante === 'drawer-right' ? 'translateX(100%)' : '';
    const largo = window.matchMedia?.('(min-width: 768px)').matches; // em ecrãs largos a folha é uma janela centrada
    if (!para || !p || largo) return fim();
    mover(para, 'transform .18s ease-in'); setTimeout(fim, 180);
  };
  const pathname = usePathname(), rota0 = useRef(pathname);
  useEffect(() => setMontado(true), []);

  useEffect(() => { // fecha ao navegar (o vanilla fazia-o com bz:spa-leave)
    if (rota0.current !== pathname) { rota0.current = pathname; sair.current?.(); }
  }, [pathname]);

  useEffect(() => {
    if (!montado) return undefined;
    const antes = document.activeElement;
    empilhar(id); bloquear(); tocar('pop');
    const tirarVoltar = registarVoltar(() => dispensar()); // botão "voltar" do telemóvel
    const p = painel.current;
    if (p && !p.contains(document.activeElement)) { p.setAttribute('tabindex', '-1'); p.focus({ preventScroll: true }); } // foca a folha, não o campo: o teclado não salta ao abrir
    const tecla = (e) => {
      if (!eTopo(id)) return;
      if (e.key === 'Escape') { e.stopPropagation(); dispensar(); return; }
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
      tirarVoltar(dispensou.current); retirar(id); libertar(); tocar('close');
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
    const raw = a.y - a.y0; a.y0 = null;
    const repor = () => { if (painel.current) { painel.current.style.transition = 'transform .2s ease'; painel.current.style.transform = ''; } };
    if (peek && (raw < -36 || (raw < -8 && a.v < -0.5))) { repor(); setExpandido(true); return; }
    if (variante === 'sheet' && !cheia && raw < -40) { repor(); setExpandido(true); return; }
    if (raw > 90 || (raw > 20 && a.v > 0.6)) dispensar('translateY(100%)'); else repor();
  };
  const gesto = { onTouchStart: ini, onTouchMove: mov, onTouchEnd: fim, onTouchCancel: fim };
  // Gaveta: deslizar para o lado de onde veio fecha-a (o movimento vertical continua a rolar a lista).
  const lado = variante === 'drawer-right' ? 1 : -1, gav = useRef(null);
  const gestoGaveta = {
    onTouchStart: (e) => { const t = e.touches[0]; gav.current = { x: t.clientX, y: t.clientY, d: 0, eixo: '' }; },
    onTouchMove: (e) => {
      const g = gav.current; if (!g) return;
      const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
      if (!g.eixo && Math.max(Math.abs(dx), Math.abs(dy)) > 8) g.eixo = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (g.eixo !== 'x' || !painel.current) return;
      g.d = Math.max(0, dx * lado); painel.current.style.transition = 'none'; painel.current.style.transform = `translateX(${g.d * lado}px)`;
    },
    onTouchEnd: () => {
      const g = gav.current; gav.current = null; if (!g || g.eixo !== 'x' || !painel.current) return;
      if (g.d > 70) dispensar(`translateX(${lado * 100}%)`); else { painel.current.style.transition = 'transform .2s ease'; painel.current.style.transform = ''; }
    },
  };
  // Como no Instagram/Facebook: com o conteúdo no topo, puxar para baixo em qualquer ponto da folha fecha-a.
  const doCorpo = useRef(null);
  const gestoCorpo = {
    onTouchStart: (e) => {
      doCorpo.current = null; const alvo = e.target, p = painel.current;
      if (e.touches.length !== 1 || !p?.contains(alvo) || alvo.closest('.modal-hd,.sheet-drag-handle,input,textarea,select,canvas,[contenteditable]')) return;
      for (let n = alvo; n && n !== p.parentElement; n = n.parentElement) if (n.scrollTop > 0) return;
      doCorpo.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, activo: false };
    },
    onTouchMove: (e) => {
      const g = doCorpo.current; if (!g) return;
      if (!g.activo) {
        const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (dy <= 0 || Math.abs(dx) > dy) { doCorpo.current = null; return; }
        g.activo = true; ini(e);
      }
      mov(e);
    },
    onTouchEnd: () => { if (doCorpo.current?.activo) fim(); doCorpo.current = null; },
    onTouchCancel: () => { if (doCorpo.current?.activo) fim(); doCorpo.current = null; },
  };

  // Teclado aberto: a folha sobe e encolhe para o campo não ficar tapado.
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!montado || !vv || variante !== 'sheet') return undefined;
    const ajustar = () => {
      const p = painel.current, bd = p?.parentElement; if (!bd) return;
      const teclado = window.innerHeight - vv.height - vv.offsetTop, aberto = teclado > 120;
      bd.style.bottom = aberto ? `${teclado}px` : ''; p.style.maxHeight = aberto ? `${vv.height - 12}px` : '';
      if (aberto && p.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: 'nearest' });
    };
    vv.addEventListener('resize', ajustar); vv.addEventListener('scroll', ajustar); ajustar();
    return () => { vv.removeEventListener('resize', ajustar); vv.removeEventListener('scroll', ajustar); };
  }, [montado, variante]);

  const puxador = <div className="sheet-drag-handle" aria-hidden="true" {...gesto} onClick={peek ? () => setExpandido(true) : undefined} />;

  if (!montado) return null;
  const fundo = (e) => { if (e.target === e.currentTarget) dispensar(); };
  // Folha `cheia` em cadeia: seta para voltar um nível (quando há nível anterior) e X que fecha a cadeia toda.
  // Por defeito a folha tem a altura do conteúdo (bottom sheet) e pode ser puxada para cima.
  const alta = variante === 'sheet' && cheia; // só páginas multifunções ocupam o ecrã todo
  const cab = titulo ? <div className="modal-hd" {...(variante === 'sheet' ? gesto : {})}>{fecharTudo || alta ? <button type="button" className="modal-x modal-voltar" onClick={() => dispensar()} aria-label="Voltar"><Icone n="chevronLeft" s={20} w={2.2} /></button> : null}<h3 id={tid}>{titulo}</h3>{alta && !fecharTudo ? null : <button type="button" className="modal-x" onClick={() => dispensar(undefined, fecharTudo)} aria-label="Fechar"><Icone n="close" s={18} w={2} /></button>}</div> : null;
  const aria = { onFocus: lembrar, role: variante === 'alert' ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-labelledby': titulo ? tid : undefined, 'aria-label': titulo ? undefined : rotulo, ref: painel };
  const subtitulo = sub ? <p className="u-caption" style={{ margin: '0 0 10px' }}>{sub}</p> : null;
  let no;
  if (variante === 'drawer-left' || variante === 'drawer-right') {
    no = <div className={`drawer-bd ${variante}`} onClick={fundo}><div className="drawer-panel" {...aria} {...gestoGaveta}>{cab}{subtitulo}{children}</div></div>;
  } else if (variante === 'dialog') {
    no = <div className="modal-bd" onClick={fundo}><div className={`modal${grande ? ' modal-lg' : ''}`} {...aria}>{cab}{subtitulo}{children}</div></div>;
  } else if (variante === 'alert') {
    no = <div className="modal-bd modal-bd--alert" onClick={fundo}><div className="dlg" {...aria}>{children}</div></div>;
  } else if (variante === 'peek') {
    no = <div className="sheet-bd" onClick={fundo}><div className={`sheet-panel${peek ? ' sheet-panel--peek' : ''}`} {...aria}>{puxador}<div className="sheet-peek-scroll">{cab}{subtitulo}{children}</div>{peek && <div className="sheet-peek-fade" aria-hidden="true" />}</div></div>;
  } else { // sheet
    no = (
      <div className="sheet-bd" onClick={fundo}>
        <div className={`sheet-panel${grande ? ' sheet-panel--lg' : ''}${alta ? ' sheet-panel--cheia' : expandido ? ' sheet-panel--alta' : ''}${titulo ? ' mdl' : ''}`} {...aria} {...gestoCorpo}>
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

// Moldura de uma página aberta em folha por cima do ecrã anterior (rotas interceptadas, ver components/Fluxo.jsx).
// Não usa portal nem guarda de histórico próprios: o histórico é o do router. Entra na pilha para o Esc,
// os gestos e os diálogos abertos por cima saberem que há uma folha.
export function MolduraRota({ titulo, voltar, fechar, children }) {
  const id = useId(), painel = useRef(null), sair = useRef(voltar);
  sair.current = voltar;
  useEffect(() => {
    const antes = document.activeElement;
    empilhar(id); bloquear();
    painel.current?.focus();
    const tecla = (e) => { if (e.key === 'Escape' && eTopo(id)) { e.stopPropagation(); sair.current(); } };
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('keydown', tecla); retirar(id); libertar(); if (antes && document.contains(antes)) antes.focus?.(); };
  }, [id]);
  return (
    <div className="sheet-bd">
      <div className="sheet-panel sheet-panel--cheia mdl" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={painel}>
        <div className="modal-hd">
          <button type="button" className="modal-x modal-voltar" onClick={voltar} aria-label="Voltar"><Icone n="chevronLeft" s={20} w={2.2} /></button>
          <h3>{titulo}</h3>
          <button type="button" className="modal-x" onClick={fechar} aria-label="Fechar"><Icone n="close" s={18} w={2} /></button>
        </div>
        <div className="mdl-body"><div className="fl-rota">{children}</div></div>
      </div>
    </div>
  );
}
