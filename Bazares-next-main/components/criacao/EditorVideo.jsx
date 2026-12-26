'use client';
import { confirmar } from '@/lib/camadas';
import { useVoltar } from '@/lib/useVoltar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icone from '@/components/Icone';
import { request } from '@/lib/api';
import { ADESIVOS, ASPECTOS, CORES_TEXTO, FILTROS, FUNDOS_TEXTO, MAX_OVERLAYS, MIN_CLIP, VELOCIDADES, ZONAS, apagarRascunhoVideo, aspectoSaida, comRetry, cortarNoAparelho, vaiCortarNoAparelho, duracaoSaida, estadoInicial, estiloOverlay, filtroCss, fmt, guardarRascunhoVideo, janelaAudio, juntarLook, limitar, medidasQuadro, montarFormVideo, moverCorte, novoOverlay, posicaoAudio, restaurarRascunho, sondarJob, velLabel, zonaTapada } from '@/lib/edicao-video';
import { bloquear, libertar } from '@/lib/scroll-lock';

const FERRAMENTAS = [['formato', 'Formato', 'video'], ['velocidade', 'Velocidade', 'clock'], ['filtros', 'Filtros', 'sparkle'], ['ajustes', 'Ajustes', 'sliders'], ['texto', 'Texto', 'type'], ['autocolantes', 'Autocolantes', 'star'], ['musica', 'Música', 'music'], ['capa', 'Capa', 'image']];
const preencher = (v, min, max) => ({ '--p': `${((v - min) / (max - min || 1)) * 100}%` });
const sinal = (v) => (v > 0 ? `+${v}` : `${v}`);

// Editor de vídeo em ecrã inteiro (porta de video-editor.js). Devolve, por `onConcluir`, { jobId, resultUrl, thumbnailUrl, durationSec, aspect } já processado
// no servidor. `target`: 'reels' | 'stories' (decide as zonas tapadas pela app). O progresso da edição fica guardado por vídeo (rascunho automático).
export default function EditorVideo({ file, target = 'reels', maxSeconds = 60, onConcluir, onCancelar }) {
  const [url, setUrl] = useState(null);
  const [meta, setMeta] = useState({ dur: 0, vw: 0, vh: 0, pronto: false, semPrev: false });
  const [ed, setEd] = useState(() => estadoInicial(0, maxSeconds));
  const edRef = useRef(ed); const metaRef = useRef(meta); metaRef.current = meta;
  const [aba, setAba] = useState('filtros'), [painel, setPainel] = useState(true);
  const [tocar, setTocar] = useState(false), [seguro, setSeguro] = useState(false), [restaurado, setRestaurado] = useState(false);
  const [palco, setPalco] = useState({ w: 0, h: 0 });
  const [tira, setTira] = useState({ n: 0, urls: [] }), [miniatura, setMiniatura] = useState(''), [capaImg, setCapaImg] = useState('');
  const [aviso, setAviso] = useState(''), [novoTexto, setNovoTexto] = useState('');
  const [biblio, setBiblio] = useState({ itens: null, a: false, erro: false }), [abaAudio, setAbaAudio] = useState('library');
  const [proc, setProc] = useState(null); // null | { texto, pct } | { erro, tentar }
  const videoRef = useRef(null), audioRef = useRef(null), palcoRef = useRef(null), quadroRef = useRef(null), trimRef = useRef(null), cabecaRef = useRef(null), durRef = useRef(null), audioInput = useRef(null), textoRef = useRef(null);
  const fechado = useRef(false), concluido = useRef(false), job = useRef(null), prep = useRef(null), capaPendente = useRef(false), audioObj = useRef(null), avisoT = useRef(0);
  const ocupado = !!proc && !proc.erro;

  const aplicar = useCallback((parcial) => { const n = { ...edRef.current, ...(typeof parcial === 'function' ? parcial(edRef.current) : parcial) }; edRef.current = n; setEd(n); return n; }, []);
  const avisar = (t, ms = 2200) => { setAviso(t); clearTimeout(avisoT.current); avisoT.current = setTimeout(() => setAviso(''), ms); };
  const look = useMemo(() => juntarLook(ed), [ed]);

  // Ciclo de vida: URL do vídeo, limpeza e rascunho ao sair (interrompida = guarda; concluída = apaga).
  useEffect(() => {
    fechado.current = false; const u = URL.createObjectURL(file); setUrl(u);
    return () => {
      fechado.current = true; URL.revokeObjectURL(u); if (audioObj.current) URL.revokeObjectURL(audioObj.current);
      try { if (metaRef.current.pronto && !concluido.current) guardarRascunhoVideo(localStorage, file, edRef.current); } catch {}
      clearTimeout(avisoT.current);
    };
  }, [file]);
  useEffect(() => { // rascunho automático (meio segundo depois de cada alteração)
    if (!meta.pronto || concluido.current) return;
    const t = setTimeout(() => { try { guardarRascunhoVideo(localStorage, file, ed); } catch {} }, 500);
    return () => clearTimeout(t);
  }, [ed, meta.pronto, file]);
  useEffect(() => {
    bloquear();
    const tecla = (e) => { if (e.key === 'Escape' && !ocupado) onCancelar?.(); };
    window.addEventListener('keydown', tecla);
    return () => { libertar(); window.removeEventListener('keydown', tecla); };
  }, [onCancelar, ocupado]);
  useEffect(() => { // o quadro ocupa sempre o máximo do espaço livre
    const el = palcoRef.current; if (!el) return;
    const medir = () => setPalco({ w: Math.max(0, el.clientWidth - 24), h: Math.max(0, el.clientHeight - 12) });
    medir(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null; ro?.observe(el); window.addEventListener('resize', medir);
    return () => { ro?.disconnect(); window.removeEventListener('resize', medir); };
  }, []);

  // ── Vídeo: metadados, miniaturas e reprodução ──
  const capturar = useCallback((soCapa) => {
    const v = videoRef.current; if (!v || !v.videoWidth) return;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 96; const sc = Math.max(96 / v.videoWidth, 96 / v.videoHeight), dw = v.videoWidth * sc, dh = v.videoHeight * sc;
      c.getContext('2d').drawImage(v, (96 - dw) / 2, (96 - dh) / 2, dw, dh); const d = c.toDataURL('image/jpeg', 0.7);
      setCapaImg(d); if (!soCapa) setMiniatura((m) => m || d);
    } catch {}
  }, []);
  function aoMeta() {
    const v = videoRef.current; if (!v) return; const dur = v.duration || 0;
    setMeta((m) => ({ ...m, dur, vw: v.videoWidth || 0, vh: v.videoHeight || 0, pronto: true }));
    let r = null; try { r = restaurarRascunho(localStorage, file, dur, maxSeconds); } catch {}
    const e = r || estadoInicial(dur, maxSeconds); edRef.current = e; setEd(e);
    if (r) { setRestaurado(true); avisar('Retomámos a sua edição anterior deste vídeo.', 2600); capaPendente.current = true; try { v.currentTime = Math.min(e.cover || e.start, dur); } catch {} }
  }
  const pintarCabeca = useCallback(() => {
    const v = videoRef.current, e = edRef.current, d = metaRef.current.dur; if (!v || !d) return;
    const t = limitar(v.currentTime, e.start, e.end);
    if (cabecaRef.current) cabecaRef.current.style.left = `${(t / d) * 100}%`;
    if (durRef.current) durRef.current.textContent = `${fmt(Math.max(0, (t - e.start) / (e.speed / 100)))} / ${fmt(duracaoSaida(e))}`;
  }, []);
  useEffect(() => { pintarCabeca(); }, [ed.start, ed.end, ed.speed, meta.dur, pintarCabeca]);
  const sincAudio = useCallback((reiniciar) => {
    const v = videoRef.current, a = audioRef.current, e = edRef.current; if (!v || !a || !e.audio?.url) return;
    if (v.paused) { a.pause(); return; }
    const pos = posicaoAudio({ t: v.currentTime, start: e.start, speed: e.speed, trimStart: e.audio.trimStart }), j = janelaAudio({ audioDuration: e.audio.duration, trimStart: e.audio.trimStart, start: e.start, end: e.end, speed: e.speed });
    a.volume = (e.audio.volume ?? 80) / 100;
    if (pos >= j.trimEnd - 0.05 || pos >= (a.duration || e.audio.duration || Infinity)) { if (!a.paused) a.pause(); return; }
    if (reiniciar || Math.abs(a.currentTime - pos) > 0.4) { try { a.currentTime = pos; } catch {} }
    if (a.paused) a.play().catch(() => {});
  }, []);
  useEffect(() => { // ciclo de reprodução dentro do troço escolhido (o mesmo que sai exportado)
    if (!tocar) return; let raf, n = 0;
    const passo = () => {
      const v = videoRef.current, e = edRef.current; if (!v) return;
      if (v.currentTime >= e.end - 0.04 || v.ended) { v.currentTime = e.start; sincAudio(true); } else if (e.audio) { n = (n + 1) % 20; if (n === 0) sincAudio(false); }
      pintarCabeca(); raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo); return () => cancelAnimationFrame(raf);
  }, [tocar, pintarCabeca, sincAudio]);
  useEffect(() => { const v = videoRef.current; if (v) v.playbackRate = ed.speed / 100; if (v && !v.paused) sincAudio(true); }, [ed.speed, sincAudio]);
  useEffect(() => { const v = videoRef.current; if (v) v.muted = !!ed.audio || !ed.keepOriginal; }, [ed.audio, ed.keepOriginal]);
  useEffect(() => { // fonte e volume da música
    const a = audioRef.current; if (!a) return;
    if (ed.audio?.url) { if (a.getAttribute('src') !== ed.audio.url) a.src = ed.audio.url; a.volume = (ed.audio.volume ?? 80) / 100; } else { a.pause(); a.removeAttribute('src'); }
  }, [ed.audio?.url, ed.audio?.volume]); // eslint-disable-line react-hooks/exhaustive-deps
  function alternarReproducao() {
    const v = videoRef.current, e = edRef.current; if (!v || ocupado) return;
    if (v.paused) { if (v.currentTime < e.start || v.currentTime >= e.end - 0.05) v.currentTime = e.start; v.play().catch(() => {}); } else v.pause();
  }
  useEffect(() => { // tira de miniaturas ao longo da linha do tempo (só estética: se falhar, a pista fica neutra)
    if (!meta.pronto || !meta.dur || !url) return; let cancel = false;
    const t = setTimeout(async () => {
      const N = Math.max(6, Math.min(14, Math.round((trimRef.current?.clientWidth || 320) / 38) || 8)); setTira({ n: N, urls: [] });
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
      const c = document.createElement('canvas'); c.width = 48; c.height = 64; const x = c.getContext('2d');
      const salto = (tt) => new Promise((ok) => { let f = false; const fim = (r) => { if (f) return; f = true; v.removeEventListener('seeked', s); clearTimeout(to); ok(r); }; const s = () => fim(true), to = setTimeout(() => fim(false), 1800); v.addEventListener('seeked', s); try { v.currentTime = tt; } catch { fim(false); } });
      try {
        await new Promise((r) => { v.addEventListener('loadeddata', r, { once: true }); v.addEventListener('error', r, { once: true }); setTimeout(r, 2500); });
        if (!v.videoWidth) throw new Error('sem-quadro');
        for (let i = 0; i < N && !cancel; i++) {
          if (!(await salto(((i + 0.5) / N) * meta.dur))) break;
          const sc = Math.max(48 / v.videoWidth, 64 / v.videoHeight), dw = v.videoWidth * sc, dh = v.videoHeight * sc; x.drawImage(v, (48 - dw) / 2, (64 - dh) / 2, dw, dh);
          const d = c.toDataURL('image/jpeg', 0.55); if (!cancel) setTira((p) => ({ n: N, urls: [...p.urls, d] }));
        }
      } catch {}
      try { v.removeAttribute('src'); v.load(); } catch {}
    }, 350);
    return () => { cancel = true; clearTimeout(t); };
  }, [meta.pronto, meta.dur, url]);

  // ── Corte (pegas + toque na pista) ──
  function aoTocarPista(e) {
    const m = metaRef.current; if (!m.dur || ocupado) return;
    const v = videoRef.current, pista = e.currentTarget, handle = e.target.closest('.bze-handle'), which = handle ? handle.dataset.h : null;
    if (v && !v.paused) v.pause(); e.preventDefault(); try { pista.setPointerCapture(e.pointerId); } catch {}
    const tempo = (x) => { const r = pista.getBoundingClientRect(); return limitar((x - r.left) / r.width, 0, 1) * metaRef.current.dur; };
    const procurar = (x) => { const ed0 = edRef.current; v.currentTime = limitar(tempo(x), ed0.start, ed0.end); pintarCabeca(); };
    if (!which) procurar(e.clientX);
    const mover = (ev) => {
      if (!which) return procurar(ev.clientX);
      const e0 = edRef.current, j = moverCorte(which, tempo(ev.clientX), { start: e0.start, end: e0.end, duration: metaRef.current.dur, max: maxSeconds });
      const foraDaCapa = e0.cover < j.start || e0.cover > j.end;
      aplicar({ ...j, ...(foraDaCapa ? { cover: j.start } : {}) }); if (foraDaCapa) capaPendente.current = true;
      v.currentTime = which === 'start' ? j.start : Math.max(j.start, j.end - 0.05);
    };
    const fim = () => { pista.removeEventListener('pointermove', mover); pista.removeEventListener('pointerup', fim); pista.removeEventListener('pointercancel', fim); };
    pista.addEventListener('pointermove', mover); pista.addEventListener('pointerup', fim); pista.addEventListener('pointercancel', fim);
  }
  function definirCapa() {
    const v = videoRef.current, e = edRef.current; if (!v) return;
    const t = limitar(v.currentTime, e.start, e.end); aplicar({ cover: t }); capturar(true); avisar('Capa escolhida.', 1400);
  }

  // ── Texto e autocolantes ──
  const frame = useMemo(() => medidasQuadro({ palcoW: palco.w || 1, palcoH: palco.h || 1, ar: aspectoSaida({ rotation: ed.rotation, aspect: ed.aspect, vw: meta.vw, vh: meta.vh }), rotation: ed.rotation, vw: meta.vw, vh: meta.vh }), [palco, ed.rotation, ed.aspect, meta.vw, meta.vh]);
  const sel = ed.overlays.find((o) => o.id === ed.selId) || null;
  function adicionarOverlay(parcial) {
    const e = edRef.current; if (e.overlays.length >= MAX_OVERLAYS) return avisar(`Máximo de ${MAX_OVERLAYS} elementos por vídeo.`);
    const ov = novoOverlay(e.overlays, parcial); aplicar({ overlays: [...e.overlays, ov], selId: ov.id });
  }
  const mudarOv = (id, parcial) => aplicar((e) => ({ overlays: e.overlays.map((o) => (o.id === id ? { ...o, ...parcial } : o)) }));
  function adicionarTexto() { const t = novoTexto.trim().slice(0, 80); if (!t) return; adicionarOverlay({ type: 'text', text: t, color: '#ffffff', fontSize: 22 }); setNovoTexto(''); }
  function arrastarOv(e, id) {
    if (ocupado) return; e.stopPropagation(); e.preventDefault();
    const jaSel = edRef.current.selId === id; aplicar({ selId: id });
    const r = quadroRef.current.getBoundingClientRect(), el = e.currentTarget, x0 = e.clientX, y0 = e.clientY; let moveu = false;
    try { el.setPointerCapture(e.pointerId); } catch {}
    const mover = (ev) => { if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 5) moveu = true; if (!moveu) return; mudarOv(id, { x: limitar(((ev.clientX - r.left) / r.width) * 100, 3, 97), y: limitar(((ev.clientY - r.top) / r.height) * 100, 3, 97) }); };
    const fim = () => { el.removeEventListener('pointermove', mover); el.removeEventListener('pointerup', fim); el.removeEventListener('pointercancel', fim); if (!moveu && jaSel && edRef.current.overlays.find((o) => o.id === id)?.type === 'text') { setAba('texto'); setPainel(true); setTimeout(() => textoRef.current?.focus(), 0); } };
    el.addEventListener('pointermove', mover); el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  }

  // ── Música ──
  useEffect(() => { // biblioteca pessoal
    let vivo = true; setBiblio((b) => ({ ...b, a: true }));
    request('GET', '/media/audio').then((r) => vivo && setBiblio({ itens: r?.data?.audios || [], a: false, erro: false })).catch(() => vivo && setBiblio({ itens: null, a: false, erro: true }));
    return () => { vivo = false; };
  }, []);
  function escolherAudio({ mode, ficheiro, item }) {
    if (audioObj.current) { URL.revokeObjectURL(audioObj.current); audioObj.current = null; }
    let url2, titulo, dur = 0;
    if (mode === 'upload') { audioObj.current = url2 = URL.createObjectURL(ficheiro); titulo = ficheiro.name.replace(/\.[a-z0-9]+$/i, ''); } else { url2 = item.audioUrl; titulo = item.title || 'Áudio'; dur = item.durationSec || 0; }
    aplicar({ keepOriginal: false, audio: { mode, id: mode === 'library' ? item.id : null, file: ficheiro || null, url: url2, title: titulo, duration: dur, trimStart: 0, volume: edRef.current.audio?.volume ?? 80 } });
    avisar('Música escolhida.');
  }
  function limparAudio(manterSom = true) {
    if (audioObj.current) { URL.revokeObjectURL(audioObj.current); audioObj.current = null; }
    if (audioInput.current) audioInput.current.value = '';
    aplicar({ audio: null, ...(manterSom ? { keepOriginal: true } : {}) });
  }
  function alternarSomOriginal() { const e = edRef.current, prox = !e.keepOriginal; if (prox && e.audio) limparAudio(true); else aplicar({ keepOriginal: prox }); }
  const jan = ed.audio ? janelaAudio({ audioDuration: ed.audio.duration, trimStart: ed.audio.trimStart, start: ed.start, end: ed.end, speed: ed.speed }) : null;
  const saidaLen = Math.max(MIN_CLIP, duracaoSaida(ed));

  // ── Recomeçar, cancelar e enviar ──
  function recomecar() {
    if (audioObj.current) { URL.revokeObjectURL(audioObj.current); audioObj.current = null; }
    try { apagarRascunhoVideo(localStorage, file); } catch {}
    const e = estadoInicial(meta.dur, maxSeconds); edRef.current = e; setEd(e); setRestaurado(false); capaPendente.current = true; const v = videoRef.current; if (v) v.currentTime = 0; avisar('Edição reposta.', 1400);
  }
  function cancelar() { if (!ocupado) onCancelar?.(); }
  useVoltar(async () => { if (!ocupado && await confirmar('As alterações vão perder-se.', { titulo: 'Sair do editor?', confirmar: 'Sair', cancelar: 'Continuar', perigo: true })) onCancelar?.(); });
  async function enviar() {
    try {
      if (!job.current) {
        setProc({ texto: 'A enviar o vídeo…', pct: 8 });
        const fd = montarFormVideo(edRef.current, target, prep.current, juntarLook(edRef.current));
        // Um envio grande demora: 3 min por tentativa e uma única repetição (só se for erro de rede).
        const r = await comRetry(() => request('POST', '/media/video/process', { body: fd, timeout: 180000, tries: 1 }), 1);
        const id = r?.data?.jobId; if (!id) throw { message: 'Não foi possível iniciar o processamento do vídeo.' }; job.current = id;
      }
      const res = await sondarJob({
        pedir: () => request('GET', `/media/video/process/${encodeURIComponent(job.current)}`), ativo: () => !fechado.current,
        aoProgresso: (d) => setProc({ texto: d.instavel ? 'Ligação instável — a continuar a verificar…' : d.status === 'PROCESSING' ? `A processar… ${d.progress || 0}%` : 'A preparar…', pct: Math.max(5, d.progress || 0) }),
      });
      if (!res || fechado.current) return;
      concluido.current = true; try { apagarRascunhoVideo(localStorage, file); } catch {}
      onConcluir?.({ jobId: job.current, ...res, aspect: edRef.current.aspect === 'original' ? '' : edRef.current.aspect });
    } catch (er) {
      if (er?.falhou) { job.current = null; setProc({ erro: er.message, tentar: true }); return; } // job falhado: não adianta voltar a perguntar por ele — tentar de novo reenvia (sem recortar outra vez)
      setProc({ erro: job.current ? 'A ligação falhou a meio da verificação — o seu vídeo já está no servidor, não precisa de o enviar outra vez.' : (er?.message || 'Não foi possível enviar o vídeo.'), tentar: true });
    }
  }
  async function avancar() {
    if (ocupado) return;
    let e = edRef.current; if (e.end - e.start < MIN_CLIP) return avisar('O corte tem de ter pelo menos meio segundo.');
    videoRef.current?.pause(); setProc({ texto: 'A preparar…', pct: 5 });
    try {
      if (e.audio?.mode === 'upload' && !e.audio.id) {
        setProc({ texto: 'A guardar o áudio na sua biblioteca…', pct: 6 });
        const fd = new FormData(); fd.append('audio', e.audio.file); fd.append('title', e.audio.title || e.audio.file.name);
        const r = await comRetry(() => request('POST', '/media/audio', { body: fd, timeout: 120000, tries: 1 }), 2);
        const id = r?.data?.audio?.id; if (!id) throw { message: 'Não foi possível guardar o áudio.' };
        e = aplicar({ audio: { ...e.audio, id } });
      }
      // Recorte no telemóvel antes de subir: só o troço escolhido viaja pela rede móvel (se o browser não suportar, segue o ficheiro bruto).
      let blob = file, ts = e.start, te = e.end, rec = false;
      if (vaiCortarNoAparelho(file, e.start, e.end, meta.dur)) {
        setProc({ texto: 'A recortar no telemóvel…', pct: 7 });
        const t = await cortarNoAparelho(file, e.start, e.end, () => fechado.current);
        if (fechado.current) return; if (t) { blob = t; ts = 0; te = e.end - e.start; rec = true; }
      }
      prep.current = { blob, trimStart: ts, trimEnd: te, recortado: rec }; // "Tentar novamente" reutiliza isto, sem recortar outra vez
      await enviar();
    } catch (er) { setProc(null); avisar(er?.message || 'Não foi possível preparar o vídeo.', 4000); }
  }
  function tentarOutraVez() { setProc({ texto: 'A tentar de novo…', pct: 5 }); enviar(); }

  const trocarAba = (id) => { if (id === aba) setPainel((p) => !p); else { setAba(id); setPainel(true); } };
  const faixa = (id, rotulo, valor, min, max, aoMudar, texto, passo = 1) => <div className="bze-slider"><label htmlFor={id}>{rotulo}</label><input id={id} type="range" className="bze-range" min={min} max={max} step={passo} value={valor} style={preencher(valor, min, max)} onChange={(e) => aoMudar(Number(e.target.value))} /><output htmlFor={id}>{texto}</output></div>;
  const css = filtroCss(look.brightness, look.contrast, look.saturation);
  const controlos = (
    <div className="bze-ovctl">
      {!sel ? <p className="bze-hint">{ed.overlays.length ? 'Toque num elemento do vídeo para o editar. Arraste para o mover.' : 'Adicione um texto ou um autocolante — fica já no vídeo e é gravado tal como o vê.'}</p> : (<>
        {zonaTapada(target, sel) && <p className="bze-warn">Aqui a aplicação tapa o vídeo com {zonaTapada(target, sel)}. Suba ou desça o elemento.</p>}
        {sel.type === 'text' && <input ref={textoRef} className="input" value={sel.text} maxLength={80} aria-label="Texto do elemento" onChange={(e) => mudarOv(sel.id, { text: e.target.value })} style={{ marginBottom: 8 }} />}
        {sel.type === 'text' && <div className="bze-colors">{CORES_TEXTO.map((c) => <button key={c} type="button" className={'bze-color' + (sel.color === c ? ' on' : '')} style={{ background: c }} aria-label={`Cor ${c}`} aria-pressed={sel.color === c} onClick={() => mudarOv(sel.id, { color: c })} />)}</div>}
        {sel.type === 'text' && <div className="bze-chips bze-chips-sm">
          {FUNDOS_TEXTO.map((b) => <button key={b.id} type="button" className={'bze-chip' + ((sel.bg || 'none') === b.id ? ' on' : '')} onClick={() => mudarOv(sel.id, { bg: b.id, ...(b.id === 'light' && sel.color.toLowerCase() === '#ffffff' ? { color: '#000000' } : {}) })}>{b.id === 'none' ? 'Sem fundo' : 'Fundo ' + b.label.toLowerCase()}</button>)}
          <button type="button" className={'bze-chip' + (sel.outline ? ' on' : '')} aria-pressed={!!sel.outline} onClick={() => mudarOv(sel.id, { outline: !sel.outline })}>Contorno</button>
        </div>}
        {faixa('ve-ov-tam', 'Tamanho', sel.fontSize, 10, 80, (v) => mudarOv(sel.id, { fontSize: v }), Math.round(sel.fontSize))}
        <div className="bze-inline"><button type="button" className="bze-pillbtn danger" onClick={() => aplicar({ overlays: ed.overlays.filter((o) => o.id !== sel.id), selId: null })}><Icone n="trash" s={15} w={2} /> Apagar</button></div>
      </>)}
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className={'bze' + (ocupado || proc?.erro ? ' is-busy' : '')} role="dialog" aria-modal="true" aria-label="Editar vídeo">
      <header className="bze-top">
        <button type="button" className="bze-circle" onClick={cancelar} aria-label="Voltar" disabled={ocupado}><Icone n="chevronLeft" s={22} w={2.2} /></button>
        <div className="bze-title"><b>Editar vídeo</b><small role="status">{aviso ? aviso : <span ref={durRef}>{meta.pronto ? '' : 'A carregar…'}</span>}</small></div>
        <button type="button" className="bze-cta" onClick={avancar} disabled={!meta.pronto || ocupado}>{ocupado ? 'A processar…' : 'Avançar'}</button>
      </header>

      <section className="bze-stage" ref={palcoRef}>
        <div className={'bze-frame' + (tocar ? ' is-playing' : '')} ref={quadroRef} style={{ width: frame.fw, height: frame.fh }}
          onPointerDown={(e) => { if (!e.target.closest('.bze-ov') && ed.selId) aplicar({ selId: null }); }}
          onClick={(e) => { if (e.target.closest('.bze-ov') || e.target.closest('.bze-noprev') || e.target.closest('.bze-safebtn')) return; alternarReproducao(); }}>
          <div className="bze-vwrap" style={{ filter: css, WebkitFilter: css }}>
            {url && <video ref={videoRef} src={url} playsInline preload="auto" disablePictureInPicture onLoadedMetadata={aoMeta} onLoadedData={() => capturar(false)} onError={() => setMeta((m) => ({ ...m, semPrev: true }))}
              onPlay={() => { setTocar(true); sincAudio(true); }} onPause={() => { setTocar(false); audioRef.current?.pause(); pintarCabeca(); }}
              onSeeked={() => { pintarCabeca(); if (capaPendente.current) { capaPendente.current = false; capturar(true); } }}
              style={{ ...(frame.video ? { width: frame.video.w, height: frame.video.h } : {}), transform: `translate(-50%,-50%) rotate(${ed.rotation}deg)` }} />}
          </div>
          <div className="bze-ovl">
            {ed.overlays.map((o) => <div key={o.id} className={'bze-ov' + (ed.selId === o.id ? ' sel' : '')} style={estiloOverlay(o, frame.fw)} onPointerDown={(e) => arrastarOv(e, o.id)}>{o.text}</div>)}
          </div>
          <div className="bze-safe" hidden={!seguro}>{(ZONAS[target] || []).map((z) => <i key={z[4]} style={{ left: `${z[0]}%`, top: `${z[1]}%`, width: `${z[2]}%`, height: `${z[3]}%` }}><b>{z[4]}</b></i>)}</div>
          <button type="button" className={'bze-safebtn' + (seguro ? ' on' : '')} aria-pressed={seguro} aria-label="Mostrar zonas tapadas pela aplicação" onClick={() => { setSeguro(!seguro); if (!seguro && ed.aspect !== '9:16') avisar('Dica: escolha o formato 9:16 para as zonas ficarem certas.', 2600); }}>Zonas</button>
          <button type="button" className="bze-play" aria-label={tocar ? 'Pausar pré-visualização' : 'Reproduzir pré-visualização'} onClick={(e) => { e.stopPropagation(); alternarReproducao(); }}><Icone n={tocar ? 'pause' : 'play'} s={28} w={2} /></button>
          {meta.semPrev && <div className="bze-noprev">Não conseguimos mostrar a pré-visualização deste formato, mas pode continuar — o vídeo é processado na mesma.</div>}
        </div>
      </section>

      <section className="bze-timeline">
        <div className="bze-tl-row"><span>{fmt(ed.start)}</span><span className={'bze-len' + (ed.end - ed.start >= maxSeconds - 0.05 && meta.dur > maxSeconds ? ' is-max' : '')}>{fmt(duracaoSaida(ed))}{ed.speed !== 100 ? ` · ${velLabel(ed.speed)}` : ''}{ed.end - ed.start >= maxSeconds - 0.05 && meta.dur > maxSeconds ? ' · máx.' : ''}</span><span>{fmt(ed.end)}</span></div>
        <div className="bze-trim" ref={trimRef} aria-label="Cortar o vídeo" onPointerDown={aoTocarPista}>
          <div className="bze-strip">{Array.from({ length: tira.n }, (_, i) => <i key={i} style={tira.urls[i] ? { backgroundImage: `url(${tira.urls[i]})` } : undefined} />)}</div>
          {meta.dur > 0 && (() => { const l = (ed.start / meta.dur) * 100, r = (ed.end / meta.dur) * 100; return (<>
            <div className="bze-dim bze-dim-l" style={{ width: `${l}%` }} /><div className="bze-dim bze-dim-r" style={{ width: `${100 - r}%` }} />
            <div className="bze-sel" style={{ left: `${l}%`, width: `${r - l}%` }} />
            <div className="bze-handle bze-handle-l" data-h="start" role="slider" aria-label="Início do corte" aria-valuenow={Math.round(ed.start * 10) / 10} style={{ left: `${l}%` }} />
            <div className="bze-handle bze-handle-r" data-h="end" role="slider" aria-label="Fim do corte" aria-valuenow={Math.round(ed.end * 10) / 10} style={{ left: `${r}%` }} />
          </>); })()}
          <div className="bze-head" ref={cabecaRef} />
        </div>
      </section>

      <section className={'bze-panels' + (painel ? '' : ' is-closed')}>
        <div className="bze-panel" hidden={aba !== 'formato'}>
          <div className="bze-group"><span className="bze-label">Proporção</span><div className="bze-chips">{ASPECTOS.map((a) => <button key={a.id} type="button" className={'bze-chip' + (ed.aspect === a.id ? ' on' : '')} aria-pressed={ed.aspect === a.id} onClick={() => aplicar({ aspect: a.id })}>{a.label}</button>)}</div></div>
          <div className="bze-group bze-group-row"><div className="bze-inline">
            <button type="button" className="bze-roundbtn" aria-label="Rodar à esquerda" onClick={() => aplicar({ rotation: (((ed.rotation - 90) % 360) + 360) % 360 })}><Icone n="rotateLeft" s={20} w={2} /></button>
            <button type="button" className="bze-roundbtn" aria-label="Rodar à direita" onClick={() => aplicar({ rotation: (((ed.rotation + 90) % 360) + 360) % 360 })}><Icone n="rotateRight" s={20} w={2} /></button>
            <span className="bze-hint">{ed.rotation}°</span>
          </div></div>
          {restaurado && <button type="button" className="bze-link" onClick={recomecar}>Recomeçar do zero</button>}
        </div>

        <div className="bze-panel" hidden={aba !== 'velocidade'}>
          <div className="bze-group"><span className="bze-label">Velocidade</span><div className="bze-chips">{VELOCIDADES.map((s) => <button key={s} type="button" className={'bze-chip' + (ed.speed === s ? ' on' : '')} aria-pressed={ed.speed === s} onClick={() => aplicar({ speed: s })}>{velLabel(s)}</button>)}</div></div>
          <p className="bze-hint">Mais lento ou mais rápido — a duração final e a música ajustam-se sozinhas.</p>
        </div>

        <div className="bze-panel" hidden={aba !== 'filtros'}>
          <div className="bze-chips bze-filters" style={miniatura ? { '--vethumb': `url(${miniatura})` } : undefined}>
            {FILTROS.map((f) => <button key={f.id} type="button" className={'bze-fchip' + (ed.filterId === f.id ? ' on' : '')} aria-pressed={ed.filterId === f.id} onClick={() => aplicar({ filterId: f.id, filterAmt: 100, adjB: 0, adjC: 0, adjS: 0 })}><span className="bze-fthumb" style={{ filter: filtroCss(f.brightness, f.contrast, f.saturation) }} /><span>{f.label}</span></button>)}
          </div>
          <div className={'bze-slider' + (ed.filterId === 'original' ? ' is-off' : '')}><label htmlFor="ve-amt">Intensidade</label><input id="ve-amt" type="range" className="bze-range" min={0} max={100} step={1} value={ed.filterAmt} style={preencher(ed.filterAmt, 0, 100)} onChange={(e) => aplicar({ filterAmt: Number(e.target.value) })} /><output htmlFor="ve-amt">{ed.filterAmt}%</output></div>
        </div>

        <div className="bze-panel" hidden={aba !== 'ajustes'}>
          {faixa('ve-brilho', 'Brilho', ed.adjB, -50, 50, (v) => aplicar({ adjB: v }), sinal(ed.adjB))}
          {faixa('ve-contraste', 'Contraste', ed.adjC, -50, 50, (v) => aplicar({ adjC: v }), sinal(ed.adjC))}
          {faixa('ve-cor', 'Cor', ed.adjS, -50, 50, (v) => aplicar({ adjS: v }), sinal(ed.adjS))}
          <button type="button" className="bze-link" onClick={() => aplicar({ adjB: 0, adjC: 0, adjS: 0 })}>Repor ajustes</button>
        </div>

        <div className="bze-panel" hidden={aba !== 'texto'}>
          <div className="bze-group bze-group-row"><div className="bze-inline" style={{ width: '100%' }}>
            <input className="input" style={{ flex: 1, minWidth: 0 }} value={novoTexto} maxLength={80} placeholder="Escreva aqui…" aria-label="Novo texto" onChange={(e) => setNovoTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), adicionarTexto())} />
            <button type="button" className="bze-add" onClick={adicionarTexto} disabled={!novoTexto.trim()}><Icone n="plus" s={16} w={2.4} /> Novo texto</button>
          </div></div>
          {aba === 'texto' && controlos}
        </div>

        <div className="bze-panel" hidden={aba !== 'autocolantes'}>
          <div className="bze-stickers">{ADESIVOS.map((s) => <button key={s} type="button" className="bze-sticker" aria-label={`Autocolante ${s}`} onClick={() => adicionarOverlay({ type: 'sticker', text: s, color: '#ffffff', fontSize: 34 })}>{s}</button>)}</div>
          {aba === 'autocolantes' && controlos}
        </div>

        <div className="bze-panel" hidden={aba !== 'capa'}>
          <div className="bze-group bze-group-row"><button type="button" className="bze-cover" aria-label="Usar este fotograma como capa" onClick={definirCapa}>
            <span className="bze-cover-img" style={capaImg ? { backgroundImage: `url(${capaImg})` } : undefined} /><span className="bze-cover-txt"><b>Capa</b><small>{ed.cover > ed.start + 0.05 ? `Capa em ${fmt(ed.cover)}` : 'Usar este fotograma'}</small></span>
          </button></div>
          <p className="bze-hint">Leve o vídeo até ao momento que quiser e toque em Capa.</p>
        </div>

        <div className="bze-panel" hidden={aba !== 'musica'}>
          <div className="bze-switchrow"><span><b>Som original</b><small>{ed.keepOriginal ? 'O som do vídeo mantém-se' : ed.audio ? 'Desligado — a música substitui o som' : 'Desligado — o vídeo fica sem som'}</small></span>
            <button type="button" className={'bze-switch' + (ed.keepOriginal ? ' on' : '')} role="switch" aria-checked={ed.keepOriginal} aria-label="Manter o som original" onClick={alternarSomOriginal}><i /></button></div>
          {!ed.audio && (<div>
            <div className="bze-seg"><button type="button" className={abaAudio === 'library' ? 'on' : ''} onClick={() => setAbaAudio('library')}>Minha biblioteca</button><button type="button" className={abaAudio === 'upload' ? 'on' : ''} onClick={() => setAbaAudio('upload')}>Novo áudio</button></div>
            {abaAudio === 'library' ? (
              <div className="bze-list">
                {biblio.a && <p className="bze-hint">A carregar…</p>}
                {biblio.erro && <p className="bze-hint">Não foi possível carregar a sua biblioteca agora.</p>}
                {biblio.itens && !biblio.itens.length && <p className="bze-hint">Ainda não tem áudios guardados. Carregue um em “Novo áudio” — fica aqui automaticamente para usar depois sem subir outra vez.</p>}
                {biblio.itens?.length > 0 && <p className="bze-hint bze-hint-top">Sugeridas para o seu vídeo ({fmt(saidaLen)})</p>}
                {(biblio.itens || []).map((a) => ({ a, cobre: (a.durationSec || 0) >= saidaLen - 0.2 })).sort((x, y) => Number(y.cobre) - Number(x.cobre)).map(({ a, cobre }) => (
                  <button key={a.id} type="button" className="bze-track" onClick={() => escolherAudio({ mode: 'library', item: a })}>
                    <span className="bze-audioico"><Icone n="music" s={18} w={2} /></span><span className="bze-audiometa"><b>{a.title || 'Áudio'}</b><small>{(a.durationSec || 0).toFixed(0)}s</small></span><em className={'bze-badge ' + (cobre ? 'ok' : 'warn')}>{cobre ? 'Cobre o vídeo' : 'Mais curta'}</em>
                  </button>))}
              </div>
            ) : (
              <div><button type="button" className="bze-drop" onClick={() => audioInput.current?.click()}><Icone n="music" s={22} w={1.8} /><b>Escolher um áudio do telemóvel</b><small>MP3, M4A, WAV ou AAC</small></button></div>
            )}
            <input ref={audioInput} type="file" accept="audio/mpeg,audio/wav,audio/m4a,audio/aac,.mp3,.m4a,.wav,.aac" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) escolherAudio({ mode: 'upload', ficheiro: f }); }} />
          </div>)}
          {ed.audio && (
            <div className="bze-audiocard">
              <div className="bze-audiohead"><span className="bze-audioico"><Icone n="music" s={18} w={2} /></span><span className="bze-audiometa"><b>{ed.audio.title}</b><small>{ed.audio.duration ? `${fmt(ed.audio.duration)} no total` : ''}</small></span>
                <button type="button" className="bze-roundbtn sm" aria-label="Remover a música" onClick={() => limparAudio(true)}><Icone n="close" s={16} w={2.2} /></button></div>
              {faixa('ve-a-ini', 'Início', jan.trimStart, 0, Math.max(0.1, jan.maxStart), (v) => aplicar({ audio: { ...ed.audio, trimStart: v } }), fmt(jan.trimStart), 0.1)}
              {faixa('ve-a-vol', 'Volume', ed.audio.volume ?? 80, 0, 100, (v) => aplicar({ audio: { ...ed.audio, volume: v } }), `${ed.audio.volume ?? 80}%`, 5)}
              <p className="bze-hint">{jan.cobre ? `A música acompanha todo o vídeo (${fmt(Math.min(jan.outLen, jan.trimEnd - jan.trimStart))}).` : `A música dura mais ${fmt(jan.trimEnd - jan.trimStart)} a partir daqui — depois o vídeo segue em silêncio.`}</p>
            </div>
          )}
          <audio ref={audioRef} preload="auto" hidden onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (d && ed.audio && !ed.audio.duration) aplicar({ audio: { ...edRef.current.audio, duration: d } }); }} />
        </div>
      </section>

      {proc && (
        <div className="bze-progress" role="status" aria-live="polite">
          {proc.erro ? (<><p className="bze-prog-txt">{proc.erro}</p><button type="button" className="bze-cta bze-cta-block" onClick={tentarOutraVez}>Tentar novamente</button><button type="button" className="bze-link" onClick={() => { job.current = null; setProc(null); }}>Voltar à edição</button></>)
            : (<><div className="bze-prog-bar"><div className="bze-prog-fill" style={{ width: `${proc.pct || 5}%` }} /></div><p className="bze-prog-txt">{proc.texto}</p><p className="bze-prog-sub">Isto pode demorar um pouco, dependendo da sua ligação — não feche esta página.</p></>)}
        </div>
      )}

      <nav className="bze-tabs" role="tablist">
        {FERRAMENTAS.map(([id, t, ico]) => <button key={id} type="button" role="tab" aria-selected={aba === id} className={'bze-tab' + (aba === id ? ' active' : '')} onClick={() => trocarAba(id)}><span className="bze-tab-ico"><Icone n={ico} s={20} w={1.9} /></span><span>{t}</span></button>)}
      </nav>
    </div>,
    document.body
  );
}
