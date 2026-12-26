'use client';
import { perguntar } from '@/lib/camadas';
import { useVoltar } from '@/lib/useVoltar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icone from '@/components/Icone';
import { ASPECTOS, MAX_TRABALHO, MAX_ZOOM, PRESETS, canvasRodado, centroLimitado, criarHistorico, desenharFiltrado, estadoInicial, exportarImagem, filtroCss, retanguloCorte } from '@/lib/edicao-imagem';
import { bloquear, libertar } from '@/lib/scroll-lock';

const ABAS = [{ id: 'cortar', t: 'Cortar', ico: 'image' }, { id: 'filtros', t: 'Filtros', ico: 'sparkle' }, { id: 'ajustar', t: 'Ajustar', ico: 'sliders' }];
const sinal = (v) => (v > 0 ? `+${v}` : `${v}`);
const preencher = (v, min, max) => ({ '--p': `${((v - min) / (max - min || 1)) * 100}%` });

// Editor de foto em ecrã inteiro (Cortar · Filtros · Ajustar), tudo no aparelho. `fonte`: File/Blob ainda não enviado, ou URL de uma foto já publicada
// (o Cloudinary entrega com CORS aberto). Devolve, por `onConcluir(file)`, um JPEG novo com as edições aplicadas. Usado por posts, produtos e histórias.
export default function EditorImagem({ fonte, onConcluir, onCancelar }) {
  useVoltar(async () => { if (await perguntar('As alterações vão perder-se.', { titulo: 'Sair do editor?', confirmar: 'Sair', cancelar: 'Continuar', perigo: true })) onCancelar?.(); });
  const [ed, setEd] = useState(estadoInicial);
  const edRef = useRef(ed);
  const hist = useRef(null);
  if (!hist.current) hist.current = criarHistorico(estadoInicial());
  const [, setVer] = useState(0);
  const [aba, setAba] = useState('cortar'), [painel, setPainel] = useState(true);
  const [carregado, setCarregado] = useState(false), [erro, setErro] = useState(''), [aviso, setAviso] = useState('');
  const [orig, setOrig] = useState(false), [aGuardar, setAGuardar] = useState(false);
  const [tam, setTam] = useState({ w: 0, h: 0 }), [miniatura, setMiniatura] = useState('');
  const img = useRef(null), trabalho = useRef(null), rotCache = useRef(null), css = useRef({ w: 0, h: 0 });
  const palco = useRef(null), tela = useRef(null);

  // Carrega a foto (ficheiro local ou URL já publicada) e prepara a cópia reduzida de trabalho.
  useEffect(() => {
    let vivo = true, url = null;
    (async () => {
      try {
        let blob = fonte;
        if (typeof fonte === 'string') { const r = await fetch(fonte, { mode: 'cors' }); if (!r.ok) throw new Error('http'); blob = await r.blob(); }
        url = URL.createObjectURL(blob);
        const im = new Image();
        await new Promise((ok, mal) => { im.onload = ok; im.onerror = mal; im.src = url; });
        if (!vivo) return;
        const sc = Math.min(1, MAX_TRABALHO / Math.max(im.naturalWidth, im.naturalHeight));
        const w = document.createElement('canvas'); w.width = Math.max(1, Math.round(im.naturalWidth * sc)); w.height = Math.max(1, Math.round(im.naturalHeight * sc));
        w.getContext('2d').drawImage(im, 0, 0, w.width, w.height);
        img.current = im; trabalho.current = w;
        try { // miniatura da PRÓPRIA foto para os filtros (cada filtro é aplicado em CSS por cima dela)
          const t = document.createElement('canvas'); t.width = t.height = 96; const k = Math.max(96 / w.width, 96 / w.height);
          t.getContext('2d').drawImage(w, (96 - w.width * k) / 2, (96 - w.height * k) / 2, w.width * k, w.height * k); setMiniatura(t.toDataURL('image/jpeg', 0.7));
        } catch {}
        setCarregado(true);
      } catch { if (vivo) setErro(typeof fonte === 'string' ? 'Não foi possível carregar esta foto para editar.' : 'Não foi possível abrir esta foto.'); }
    })();
    return () => { vivo = false; if (url) URL.revokeObjectURL(url); };
  }, [fonte]);

  // Tamanho do palco (a foto ocupa o máximo possível).
  useEffect(() => {
    const el = palco.current; if (!el) return;
    const medir = () => setTam({ w: Math.max(0, el.clientWidth - 24), h: Math.max(0, el.clientHeight - 12) });
    medir();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null; ro?.observe(el);
    window.addEventListener('resize', medir);
    return () => { ro?.disconnect(); window.removeEventListener('resize', medir); };
  }, []);

  // Bloqueia o scroll da página por baixo e fecha com Esc.
  useEffect(() => {
    bloquear();
    const tecla = (e) => { if (e.key === 'Escape') onCancelar?.(); };
    window.addEventListener('keydown', tecla);
    return () => { libertar(); window.removeEventListener('keydown', tecla); };
  }, [onCancelar]);

  const rodada = useCallback((st) => {
    const chave = `${st.rotation}|${st.flip}`;
    if (!rotCache.current || rotCache.current.chave !== chave) rotCache.current = { chave, canvas: canvasRodado(trabalho.current, st) };
    return rotCache.current.canvas;
  }, []);

  const pintar = useCallback(() => {
    const c = tela.current; if (!c || !trabalho.current || !tam.w || !tam.h) return;
    const rot = rodada(ed), r = retanguloCorte(ed, rot.width, rot.height), ar = r.w / r.h;
    let w = tam.w, h = w / ar; if (h > tam.h) { h = tam.h; w = h * ar; }
    const cw = Math.max(40, Math.floor(w)), ch = Math.max(40, Math.floor(h)), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (css.current.w !== cw || css.current.h !== ch) { c.style.width = `${cw}px`; c.style.height = `${ch}px`; css.current = { w: cw, h: ch }; }
    const pw = Math.max(1, Math.round(cw * dpr)), ph = Math.max(1, Math.round(ch * dpr));
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    desenharFiltrado(ctx, rot, r.x, r.y, r.w, r.h, c.width, c.height, ed, orig);
  }, [ed, tam, orig, rodada]);
  useEffect(() => { if (carregado) pintar(); }, [carregado, pintar]);

  // `aplicar` muda o estado; com `guardar` (por omissão) cria também um ponto de desfazer. Os sliders passam guardar=false enquanto se arrasta.
  const aplicar = (parcial, guardar = true) => {
    const novo = { ...edRef.current, ...parcial };
    edRef.current = novo; setEd(novo);
    if (guardar && hist.current.push(novo)) setVer((v) => v + 1);
  };
  const confirmar = () => { if (hist.current.push({ ...edRef.current })) setVer((v) => v + 1); };
  const saltar = (s) => { if (!s) return; edRef.current = s; setEd(s); setVer((v) => v + 1); };

  const rodar = (d) => aplicar({ rotation: (((ed.rotation + d) % 360) + 360) % 360, cx: 0.5, cy: 0.5 });
  const mudarZoom = (z) => {
    const prox = { ...edRef.current, zoom: z }, rot = trabalho.current && rodada(prox);
    aplicar({ zoom: z, ...(rot ? centroLimitado(prox, rot.width, rot.height) : {}) }, false);
  };

  // Enquadrar: arrastar a foto dentro do recorte.
  function iniciarArrasto(e) {
    if (!carregado || !trabalho.current) return;
    const st = edRef.current, rot = rodada(st), ini = retanguloCorte(st, rot.width, rot.height);
    if (!(ini.w < rot.width - 0.5 || ini.h < rot.height - 0.5)) return;
    e.preventDefault();
    const c = e.currentTarget; try { c.setPointerCapture(e.pointerId); } catch {}
    const x0 = e.clientX, y0 = e.clientY, kx = ini.w / (css.current.w || 1), ky = ini.h / (css.current.h || 1);
    let moveu = false;
    const mover = (ev) => {
      moveu = true;
      const prox = { ...st, cx: st.cx - ((ev.clientX - x0) * kx) / rot.width, cy: st.cy - ((ev.clientY - y0) * ky) / rot.height };
      aplicar(centroLimitado(prox, rot.width, rot.height), false);
    };
    const fim = () => { c.removeEventListener('pointermove', mover); c.removeEventListener('pointerup', fim); c.removeEventListener('pointercancel', fim); if (moveu) confirmar(); };
    c.addEventListener('pointermove', mover); c.addEventListener('pointerup', fim); c.addEventListener('pointercancel', fim);
  }

  async function usar() {
    if (aGuardar || !img.current) return;
    setAGuardar(true); setAviso('');
    try {
      const blob = await exportarImagem(img.current, edRef.current);
      if (!blob) throw new Error('vazio');
      onConcluir(new File([blob], 'foto-editada.jpg', { type: 'image/jpeg' }));
    } catch { setAviso('Não foi possível gerar a foto editada.'); setAGuardar(false); }
  }

  const trocarAba = (id) => { if (id === aba) setPainel((p) => !p); else { setAba(id); setPainel(true); } };
  const fim = { onPointerUp: confirmar, onKeyUp: confirmar, onTouchEnd: confirmar };
  const slider = (id, rotulo, valor, min, max, aoMudar, texto) => (
    <div className="bze-slider"><label htmlFor={id}>{rotulo}</label><input id={id} type="range" className="bze-range" min={min} max={max} step={1} value={valor} style={preencher(valor, min, max)} onChange={(e) => aoMudar(Number(e.target.value))} {...fim} /><output htmlFor={id}>{texto}</output></div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="bze bzi" role="dialog" aria-modal="true" aria-label="Editar foto">
      <header className="bze-top">
        <button type="button" className="bze-circle" onClick={onCancelar} aria-label="Fechar"><Icone n="close" s={20} w={2.2} /></button>
        <div className="bze-title"><b>Editar foto</b><small role="status">{aviso || erro || 'Arrasta a foto para enquadrar'}</small></div>
        <button type="button" className="bze-cta" onClick={usar} disabled={!carregado || aGuardar}>{aGuardar ? 'A guardar…' : 'Usar foto'}</button>
      </header>

      <section className="bze-stage" ref={palco}>
        <div className="bzi-wrap">
          <canvas ref={tela} aria-label="Pré-visualização da foto" onPointerDown={iniciarArrasto} />
          {orig && <span className="bzi-badge">Original</span>}
          {!carregado && !erro && <span className="bzi-loading"><i className="spinner" /> A abrir a foto…</span>}
        </div>
      </section>

      <div className="bzi-bar">
        <div className="bze-inline">
          <button type="button" className="bze-roundbtn sm" disabled={!hist.current.canUndo()} onClick={() => saltar(hist.current.undo())} aria-label="Desfazer" title="Desfazer"><Icone n="undo" s={18} w={2} /></button>
          <button type="button" className="bze-roundbtn sm" disabled={!hist.current.canRedo()} onClick={() => saltar(hist.current.redo())} aria-label="Refazer" title="Refazer"><Icone n="redo" s={18} w={2} /></button>
        </div>
        <div className="bze-inline">
          <button type="button" className="bze-pillbtn" aria-label="Manter premido para ver o original"
            onPointerDown={(e) => { e.preventDefault(); setOrig(true); }} onPointerUp={() => setOrig(false)} onPointerCancel={() => setOrig(false)} onPointerLeave={() => setOrig(false)}><Icone n="eye" s={15} w={2} /> Original</button>
          <button type="button" className="bze-pillbtn" onClick={() => aplicar(estadoInicial())}>Repor</button>
        </div>
      </div>

      <section className={'bze-panels ve-panels' + (painel ? '' : ' is-closed')}>
        <div className="bze-panel" hidden={aba !== 'cortar'}>
          <div className="bze-group"><span className="bze-label">Proporção</span>
            <div className="bze-chips">{ASPECTOS.map((a) => <button key={a.id} type="button" className={'bze-chip' + (ed.aspect === a.id ? ' on' : '')} aria-pressed={ed.aspect === a.id} onClick={() => aplicar({ aspect: a.id, cx: 0.5, cy: 0.5 })}>{a.label}</button>)}</div>
          </div>
          <div className="bze-group bze-group-row"><div className="bze-inline">
            <button type="button" className="bze-roundbtn" onClick={() => rodar(-90)} aria-label="Rodar à esquerda"><Icone n="rotateLeft" s={20} w={2} /></button>
            <button type="button" className="bze-roundbtn" onClick={() => rodar(90)} aria-label="Rodar à direita"><Icone n="rotateRight" s={20} w={2} /></button>
            <button type="button" className={'bze-pillbtn' + (ed.flip ? ' on' : '')} aria-pressed={ed.flip} onClick={() => aplicar({ flip: !ed.flip })}>⇋ Espelhar</button>
          </div></div>
          {slider('ie-zoom', 'Zoom', Math.round(ed.zoom * 100), 100, MAX_ZOOM * 100, (v) => mudarZoom(v / 100), `${ed.zoom.toFixed(1)}×`)}
        </div>

        <div className="bze-panel" hidden={aba !== 'filtros'}>
          <div className="bze-chips bze-filters" style={miniatura ? { '--iethumb': `url(${miniatura})` } : undefined}>
            {PRESETS.map((p) => (
              <button key={p.key} type="button" className={'bze-fchip' + (ed.preset === p.key ? ' on' : '')} aria-pressed={ed.preset === p.key} onClick={() => aplicar({ preset: p.key, presetAmt: 100 })}>
                <span className="bze-fthumb" style={{ filter: filtroCss({ preset: p.key, presetAmt: 100, brightness: 0, contrast: 0, saturation: 0 }) }} /><span>{p.label}</span>
              </button>
            ))}
          </div>
          <div className={'bze-slider' + (ed.preset === 'original' ? ' is-off' : '')}>
            <label htmlFor="ie-amt">Intensidade</label><input id="ie-amt" type="range" className="bze-range" min={0} max={100} step={1} value={ed.presetAmt} style={preencher(ed.presetAmt, 0, 100)} onChange={(e) => aplicar({ presetAmt: Number(e.target.value) }, false)} {...fim} /><output htmlFor="ie-amt">{ed.presetAmt}%</output>
          </div>
        </div>

        <div className="bze-panel" hidden={aba !== 'ajustar'}>
          {slider('ie-brilho', 'Brilho', ed.brightness, -60, 60, (v) => aplicar({ brightness: v }, false), sinal(ed.brightness))}
          {slider('ie-contraste', 'Contraste', ed.contrast, -60, 60, (v) => aplicar({ contrast: v }, false), sinal(ed.contrast))}
          {slider('ie-cor', 'Cor', ed.saturation, -100, 100, (v) => aplicar({ saturation: v }, false), sinal(ed.saturation))}
        </div>
      </section>

      <nav className="bze-tabs" role="tablist">
        {ABAS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={aba === t.id} className={'bze-tab' + (aba === t.id ? ' active' : '')} onClick={() => trocarAba(t.id)}>
            <span className="bze-tab-ico"><Icone n={t.ico} s={20} w={1.9} /></span><span>{t.t}</span>
          </button>
        ))}
      </nav>
    </div>,
    document.body
  );
}
