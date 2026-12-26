// Editor de vídeo — lógica sem React (porta de public/js/video-editor.js). O backend não aceita o vídeo em bruto: exige um `processedVideoJobId`
// obtido em POST /media/video/process (corte + capa + ajustes + áudio, em FFmpeg) e confirmado por polling em GET /media/video/process/:jobId.
// Estas funções não tocam em React; as que usam DOM (cortarNoAparelho) só correm no browser. Testes em tools/test-criacao.mjs.

export const MIN_CLIP = 0.5;        // corte mínimo aceite pelo backend
export const AUDIO_MAX_TRIM = 60;   // segundos de música por corte
export const MAX_OVERLAYS = 12;
export const DRAFT_KEY = 'bz_ve_drafts';
export const VELOCIDADES = [50, 75, 100, 150, 200];
export const FILTROS = [
  { id: 'original', label: 'Original', brightness: 0, contrast: 0, saturation: 0 },
  { id: 'vivid', label: 'Vívido', brightness: 5, contrast: 15, saturation: 25 },
  { id: 'bw', label: 'P&B', brightness: 0, contrast: 10, saturation: -50 },
  { id: 'warm', label: 'Quente', brightness: 8, contrast: 5, saturation: 15 },
  { id: 'cool', label: 'Frio', brightness: 2, contrast: 8, saturation: -10 },
  { id: 'fade', label: 'Suave', brightness: 12, contrast: -15, saturation: -20 },
];
export const ASPECTOS = [
  { id: 'original', label: 'Original', ratio: null }, { id: '9:16', label: '9:16', ratio: 9 / 16 }, { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 }, { id: '16:9', label: '16:9', ratio: 16 / 9 },
];
export const ADESIVOS = ['🔥', '❤️', '😂', '🎉', '👍', '⭐', '💯', '😍', '👏', '✨']; // o backend desenha este texto em FFmpeg
export const CORES_TEXTO = ['#ffffff', '#000000', '#00B4FF', '#F5B800', '#FF3B30', '#0866FF'];
export const FUNDOS_TEXTO = [
  { id: 'none', label: 'Sem', hex: null, op: 0 }, { id: 'dark', label: 'Escuro', hex: '#000000', op: 0.6 },
  { id: 'light', label: 'Claro', hex: '#ffffff', op: 0.88 }, { id: 'brand', label: 'Marca', hex: '#0094E0', op: 0.92 },
];
// Zonas do ecrã que a própria app tapa por cima do vídeo (em % do quadro): [esq, topo, larg, alt, rótulo].
export const ZONAS = {
  reels: [[0, 0, 100, 9, 'Topo'], [82, 46, 18, 44, 'Botões'], [0, 76, 82, 24, 'Legenda']],
  stories: [[0, 0, 100, 12, 'Topo'], [0, 88, 100, 12, 'Responder']],
};

export const fmt = (t) => `${(Number(t) || 0).toFixed(1)}s`;
export const velLabel = (s) => `${(s / 100).toString().replace(/0$/, '')}×`;
export const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

export function estadoInicial(duracao, max) { return { start: 0, end: Math.min(duracao || 0, max), cover: 0, rotation: 0, aspect: 'original', speed: 100, filterId: 'original', filterAmt: 100, adjB: 0, adjC: 0, adjS: 0, keepOriginal: true, overlays: [], selId: null, audio: null }; }

// ── Aspecto visual ────────────────────────────────────────────────────────────────────────────────────────────
export const filtroCss = (b, c, s) => `brightness(${1 + b / 100}) contrast(${1 + c / 100}) saturate(${1 + s / 100})`;
// Filtro × intensidade + afinação manual → valores finais (-50…50), os mesmos que o backend recebe.
export function juntarLook(e) {
  const f = FILTROS.find((x) => x.id === e.filterId) || FILTROS[0], k = e.filterAmt / 100, cl = (v) => limitar(Math.round(v), -50, 50);
  return { brightness: cl(f.brightness * k + e.adjB), contrast: cl(f.contrast * k + e.adjC), saturation: cl(f.saturation * k + e.adjS) };
}
// Proporção FINAL do vídeo exportado (já com rotação e formato).
export function aspectoSaida({ rotation, aspect, vw, vh }) {
  const r90 = rotation % 180 !== 0, w = vw || 9, h = vh || 16, rw = r90 ? h : w, rh = r90 ? w : h, a = ASPECTOS.find((x) => x.id === aspect);
  return (a && a.ratio) || rw / rh;
}
// Quadro (proporção final) dentro do espaço livre, e tamanho do vídeo dentro dele como "cover" já rodado.
export function medidasQuadro({ palcoW, palcoH, ar, rotation, vw, vh }) {
  let fw = palcoW, fh = fw / ar; if (fh > palcoH) { fh = palcoH; fw = fh * ar; }
  fw = Math.max(40, Math.floor(fw)); fh = Math.max(40, Math.floor(fh));
  let video = null;
  if (vw && vh) { const r90 = rotation % 180 !== 0, rw = r90 ? vh : vw, rh = r90 ? vw : vh, s = Math.max(fw / rw, fh / rh); video = { w: vw * s, h: vh * s }; }
  return { fw, fh, video };
}

// ── Corte ─────────────────────────────────────────────────────────────────────────────────────────────────────
export const duracaoSaida = (e) => (e.end - e.start) / (e.speed / 100);
// Move uma pega do corte (which: 'start'|'end') para o tempo t, sem passar do limite máximo (empurra a outra pega).
export function moverCorte(which, t, { start, end, duration, max }) {
  const minClip = Math.min(MIN_CLIP, duration); let s = start, e = end;
  if (which === 'start') { s = Math.max(0, Math.min(t, e - minClip)); if (e - s > max) e = s + max; }
  else { e = Math.min(duration, Math.max(t, s + minClip)); if (e - s > max) s = e - max; }
  return { start: Math.max(0, s), end: Math.min(duration, e) };
}

// ── Música ────────────────────────────────────────────────────────────────────────────────────────────────────
// Troço da música que acompanha o vídeo: começa onde o utilizador escolher e dura o mesmo que o vídeo final (com a velocidade), até ao tecto.
export function janelaAudio({ audioDuration, trimStart, start, end, speed }) {
  const outLen = Math.max(MIN_CLIP, (end - start) / (speed / 100)), maxStart = Math.max(0, (audioDuration || 0) - MIN_CLIP);
  const ts = Math.max(0, Math.min(trimStart, maxStart));
  const te = Math.min(audioDuration || ts + outLen, ts + Math.min(outLen, AUDIO_MAX_TRIM));
  return { trimStart: ts, trimEnd: te, maxStart, outLen, cobre: te - ts + 0.15 >= outLen };
}
// Posição (s) da música para o instante `t` do vídeo (tempo de SAÍDA decorrido, já com a velocidade).
export const posicaoAudio = ({ t, start, speed, trimStart }) => trimStart + Math.max(0, (t - start) / (speed / 100));

// ── Texto e autocolantes ──────────────────────────────────────────────────────────────────────────────────────
// Tamanho no preview = percentagem enviada (fontSize/360 da largura) aplicada à largura REAL do quadro.
export const tamanhoOverlay = (ov, frameW) => Math.max(8, (ov.fontSize / 360) * (frameW || 360));
export function estiloOverlay(ov, frameW) {
  const bg = FUNDOS_TEXTO.find((b) => b.id === (ov.bg || 'none')), st = { left: `${ov.x}%`, top: `${ov.y}%`, color: ov.color, fontSize: `${tamanhoOverlay(ov, frameW).toFixed(1)}px` };
  if (ov.type === 'text' && bg && bg.hex) { const n = (i) => parseInt(bg.hex.slice(i, i + 2), 16); Object.assign(st, { background: `rgba(${n(1)},${n(3)},${n(5)},${bg.op})`, padding: '.28em .55em', borderRadius: '.32em', textShadow: 'none' }); }
  if (ov.type === 'text' && ov.outline) Object.assign(st, { WebkitTextStroke: '.07em #000', paintOrder: 'stroke fill' });
  return st;
}
// Zona tapada pela app onde cai o CENTRO do elemento ('' se estiver livre).
export function zonaTapada(target, ov) {
  const hit = (ZONAS[target] || []).find((z) => ov.x >= z[0] && ov.x <= z[0] + z[2] && ov.y >= z[1] && ov.y <= z[1] + z[3]);
  return !hit ? '' : hit[4] === 'Botões' ? 'os botões' : hit[4] === 'Legenda' ? 'a legenda' : hit[4] === 'Responder' ? 'a caixa de resposta' : 'a barra do topo';
}
export function novoOverlay(existentes, parcial) {
  const id = 'ov' + Date.now() + Math.floor(Math.random() * 1000);
  return { id, x: 50, y: Math.min(80, 40 + existentes.length * 9), align: 'center', ...parcial }; // cada novo nasce um pouco abaixo do anterior
}
export const overlaysParaEnvio = (overlays) => overlays.map((o) => ({
  type: o.type, text: o.text, xPct: o.x, yPct: o.y, fontSizePct: Number(((o.fontSize / 360) * 100).toFixed(2)), color: o.color, align: o.align,
  ...(o.type === 'text' && o.bg && o.bg !== 'none' ? (() => { const b = FUNDOS_TEXTO.find((x) => x.id === o.bg); return b ? { bgColor: b.hex, bgOpacity: b.op } : {}; })() : {}),
  ...(o.type === 'text' && o.outline ? { outline: true, outlineColor: '#000000' } : {}),
}));

// ── Envio ao servidor ─────────────────────────────────────────────────────────────────────────────────────────
// Corpo de POST /media/video/process. `prep`: { blob, trimStart, trimEnd, recortado } (o que ficou preparado no aparelho).
export function montarFormVideo(e, target, prep, look) {
  const fd = new FormData(), blob = prep.blob;
  fd.append('video', blob, blob.name || `recorte.${(blob.type || '').includes('mp4') ? 'mp4' : 'webm'}`);
  fd.append('target', target);
  fd.append('trimStart', prep.trimStart.toFixed(2)); fd.append('trimEnd', prep.trimEnd.toFixed(2));
  fd.append('coverTime', Math.max(0, e.cover - (prep.recortado ? e.start : 0)).toFixed(2));
  fd.append('keepOriginalAudio', e.keepOriginal ? 'true' : 'false');
  fd.append('rotation', String(e.rotation || 0));
  fd.append('brightness', String((look.brightness || 0) / 100)); fd.append('contrast', String((look.contrast || 0) / 100)); fd.append('saturation', String((look.saturation || 0) / 100));
  fd.append('speed', String((e.speed || 100) / 100)); fd.append('aspect', e.aspect || 'original');
  if (e.overlays?.length) fd.append('textOverlays', JSON.stringify(overlaysParaEnvio(e.overlays)));
  if (e.audio?.id) {
    const j = janelaAudio({ audioDuration: e.audio.duration, trimStart: e.audio.trimStart, start: e.start, end: e.end, speed: e.speed });
    fd.append('audioId', e.audio.id); fd.append('musicVolume', String((e.audio.volume ?? 80) / 100)); fd.append('musicStart', (j.trimStart || 0).toFixed(2)); fd.append('musicEnd', (j.trimEnd || 0).toFixed(2));
  }
  return fd;
}
// Repete `fn` só quando o erro é de rede (um erro "de negócio", como 413, nunca se resolve repetindo).
export async function comRetry(fn, max, pausa = 1500) {
  let ult;
  for (let i = 0; i <= max; i++) {
    try { return await fn(); } catch (e) { ult = e; if (!e?.networkError || i === max) throw e; await new Promise((r) => setTimeout(r, pausa * (i + 1))); }
  }
  throw ult;
}
// Acompanha o job até DONE. `pedir()` faz o GET; `ativo()` devolve false se o editor foi fechado. Tecto de 6 min e 16 falhas de rede seguidas.
export async function sondarJob({ pedir, aoProgresso, ativo = () => true, intervalo = 1500, intervaloErro = 2500, limiteMs = 6 * 60 * 1000, maxFalhas = 16 }) {
  const inicio = Date.now(); let falhas = 0;
  for (;;) {
    if (!ativo()) return null;
    if (Date.now() - inicio > limiteMs) throw { message: 'O processamento está a demorar muito mais do que o normal. O seu vídeo continua guardado no servidor — toque em "Tentar novamente" para continuar a verificar, ou tente mais tarde.' };
    try {
      const d = (await pedir())?.data || {}; falhas = 0;
      aoProgresso?.(d);
      if (d.status === 'DONE') return { resultUrl: d.resultUrl, thumbnailUrl: d.thumbnailUrl, durationSec: d.durationSec };
      if (d.status === 'FAILED') throw { message: d.error || 'O processamento do vídeo falhou. Tente um corte mais curto.', falhou: true };
      await new Promise((r) => setTimeout(r, intervalo));
    } catch (er) {
      if (er?.falhou) throw er;
      if (er?.networkError && falhas < maxFalhas) { falhas++; aoProgresso?.({ instavel: true }); await new Promise((r) => setTimeout(r, intervaloErro)); continue; }
      throw er;
    }
  }
}

// ── Rascunho automático (por vídeo: nome+tamanho+data; últimos 5, 7 dias) ─────────────────────────────────────
export const assinatura = (f) => `${f.name}|${f.size}|${f.lastModified}`;
export function lerRascunhos(storage, agora = Date.now()) {
  try { const all = JSON.parse(storage.getItem(DRAFT_KEY) || '{}'); Object.keys(all).forEach((k) => { if (!all[k] || agora - all[k].t > 7 * 864e5) delete all[k]; }); return all; } catch { return {}; }
}
export function escreverRascunhos(storage, all) {
  try { const out = {}; Object.keys(all).sort((a, b) => all[b].t - all[a].t).slice(0, 5).forEach((k) => { out[k] = all[k]; }); storage.setItem(DRAFT_KEY, JSON.stringify(out)); } catch {}
}
export function guardarRascunhoVideo(storage, file, e, agora = Date.now()) {
  const all = lerRascunhos(storage, agora);
  all[assinatura(file)] = { t: agora, s: { start: e.start, end: e.end, cover: e.cover, rotation: e.rotation, aspect: e.aspect, speed: e.speed, filterId: e.filterId, filterAmt: e.filterAmt, adjB: e.adjB, adjC: e.adjC, adjS: e.adjS, keepOriginal: e.keepOriginal, textOverlays: e.overlays,
    // Só músicas da biblioteca (têm URL permanente); um áudio acabado de carregar não sobrevive ao fecho.
    audio: e.audio?.mode === 'library' ? { id: e.audio.id, url: e.audio.url, title: e.audio.title, dur: e.audio.duration, trimStart: e.audio.trimStart, vol: e.audio.volume } : null } };
  escreverRascunhos(storage, all);
}
export function apagarRascunhoVideo(storage, file) { try { const all = lerRascunhos(storage); delete all[assinatura(file)]; escreverRascunhos(storage, all); } catch {} }
// Estado restaurado a partir do rascunho, validado contra a duração e os limites actuais (null se não houver).
export function restaurarRascunho(storage, file, duracao, max) {
  const d = lerRascunhos(storage)[assinatura(file)]; if (!d?.s) return null;
  const x = d.s, minClip = Math.min(MIN_CLIP, duracao);
  const start = Math.max(0, Math.min(Number(x.start) || 0, duracao - minClip));
  let end = Math.min(duracao, Math.max(start + minClip, Number(x.end) || duracao)); if (end - start > max) end = start + max;
  const e = { ...estadoInicial(duracao, max), start, end, cover: Math.max(start, Math.min(end, Number(x.cover) || start)),
    rotation: [0, 90, 180, 270].includes(x.rotation) ? x.rotation : 0, aspect: ASPECTOS.some((a) => a.id === x.aspect) ? x.aspect : 'original', speed: VELOCIDADES.includes(x.speed) ? x.speed : 100,
    filterId: FILTROS.some((f) => f.id === x.filterId) ? x.filterId : 'original', filterAmt: Number.isFinite(x.filterAmt) ? x.filterAmt : 100, adjB: Number(x.adjB) || 0, adjC: Number(x.adjC) || 0, adjS: Number(x.adjS) || 0,
    keepOriginal: x.keepOriginal !== false, overlays: Array.isArray(x.textOverlays) ? x.textOverlays.slice(0, MAX_OVERLAYS).filter((o) => o && o.id && typeof o.x === 'number') : [] };
  if (x.audio?.url) e.audio = { mode: 'library', id: x.audio.id, file: null, url: x.audio.url, title: x.audio.title || 'Áudio', duration: x.audio.dur || 0, trimStart: Number(x.audio.trimStart) || 0, volume: Number.isFinite(x.audio.vol) ? x.audio.vol : 80 };
  if (e.audio) e.keepOriginal = false;
  return e;
}

// ── Recorte no aparelho (antes de subir) ──────────────────────────────────────────────────────────────────────
// Regravar no telemóvel perde sempre alguma qualidade (o servidor ainda volta a codificar), por isso só se faz quando poupa muito:
export const vaiCortarNoAparelho = (file, start, end, dur) => !!dur && (start > 0.05 || end < dur - 0.05) && ((end - start) / dur < 0.6 || file.size > 30 * 1048576);
// Débito da regravação: generoso, sem ultrapassar muito o do original (não vale a pena inflar o ficheiro).
export function debitoVideo(largura, altura, bytes, dur) {
  const area = (largura || 720) * (altura || 1280), alvo = area >= 1920 * 1080 ? 8e6 : area >= 1280 * 720 ? 5e6 : 2.5e6;
  const origem = bytes && dur ? (bytes * 8) / dur : 0;
  return Math.round(origem ? Math.max(1.5e6, Math.min(alvo, origem * 1.3)) : alvo);
}
// video.captureStream() + MediaRecorder: só o troço escolhido sobe (muito menor em rede móvel). Devolve um Blob ou null se o browser não suportar
// (nesse caso envia-se o ficheiro bruto e o corte faz-se só no servidor — nunca bloqueia a publicação). O som passa pelo WebAudio para não sair no altifalante.
export function cortarNoAparelho(file, start, end, cancelado = () => false) {
  return new Promise((resolve) => {
    let actx = null, feito = false;
    const video = document.createElement('video');
    const fim = (blob) => {
      if (feito) return; feito = true;
      try { URL.revokeObjectURL(video.src); } catch {}
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch {}
      if (actx) { try { actx.close(); } catch {} }
      resolve(blob && blob.size > 4096 ? blob : null); // um ficheiro minúsculo é gravação vazia
    };
    try {
      if (typeof MediaRecorder === 'undefined') return resolve(null);
      video.playsInline = true; video.preload = 'auto'; video.src = URL.createObjectURL(file);
      video.addEventListener('error', () => fim(null));
      video.addEventListener('loadedmetadata', () => {
        const capturar = video.captureStream || video.mozCaptureStream;
        if (typeof capturar !== 'function') return fim(null);
        video.currentTime = start;
        video.addEventListener('seeked', async function aoSaltar() {
          video.removeEventListener('seeked', aoSaltar);
          try {
            const vs = capturar.call(video), faixas = [...vs.getVideoTracks()], AC = window.AudioContext || window.webkitAudioContext;
            let audioOk = false;
            if (AC) { try { actx = new AC(); if (actx.state === 'suspended') await actx.resume(); const src = actx.createMediaElementSource(video), dest = actx.createMediaStreamDestination(); src.connect(dest); dest.stream.getAudioTracks().forEach((t) => { faixas.push(t); audioOk = true; }); } catch { audioOk = false; } }
            if (!audioOk) vs.getAudioTracks().forEach((t) => faixas.push(t));
            const stream = new MediaStream(faixas);
            const mime = ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
            const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: debitoVideo(video.videoWidth, video.videoHeight, file.size, video.duration), audioBitsPerSecond: 128000 });
            const partes = [];
            rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) partes.push(ev.data); };
            rec.onstop = () => fim(partes.length ? new Blob(partes, { type: (mime || 'video/webm').split(';')[0] }) : null);
            rec.onerror = () => fim(null);
            rec.start(500);
            try { await video.play(); } catch { video.muted = true; try { await video.play(); } catch { try { rec.stop(); } catch { fim(null); } return; } }
            const alvo = end - start, t0 = performance.now();
            const ver = () => {
              if (feito) return;
              if (cancelado()) { try { rec.stop(); } catch { fim(null); } return; }
              if (video.currentTime - start >= alvo || video.ended || (performance.now() - t0) / 1000 >= alvo + 1.5) { video.pause(); try { rec.stop(); } catch { fim(null); } } else requestAnimationFrame(ver);
            };
            requestAnimationFrame(ver);
          } catch { fim(null); }
        });
      }, { once: true });
    } catch { fim(null); }
  });
}
