// Editor de imagens — lógica sem React (porta de public/js/image-editor.js + Bazares.EditHistory de core.js).
// Tudo é desenhado em canvas no próprio aparelho; nada depende do servidor. As funções que tocam em canvas só correm no browser;
// as contas (filtros, recorte, histórico) não precisam de DOM e têm testes em tools/test-criacao.mjs.

export const PRESETS = [
  { key: 'original', label: 'Original', grayscale: 0, sepia: 0, hue: 0, extraSat: 0, extraCon: 0, extraBri: 0 },
  { key: 'nitido', label: 'Nítido', grayscale: 0, sepia: 0, hue: 0, extraSat: 12, extraCon: 14, extraBri: 2 },
  { key: 'vivido', label: 'Vívido', grayscale: 0, sepia: 0, hue: 0, extraSat: 35, extraCon: 12, extraBri: 0 },
  { key: 'quente', label: 'Quente', grayscale: 0, sepia: 22, hue: 0, extraSat: 15, extraCon: 0, extraBri: 4 },
  { key: 'frio', label: 'Frio', grayscale: 0, sepia: 0, hue: -10, extraSat: -8, extraCon: 4, extraBri: 0 },
  { key: 'suave', label: 'Suave', grayscale: 0, sepia: 0, hue: 0, extraSat: -8, extraCon: -10, extraBri: 5 },
  { key: 'vintage', label: 'Vintage', grayscale: 0, sepia: 38, hue: -8, extraSat: -10, extraCon: -4, extraBri: 4 },
  { key: 'pb', label: 'P&B', grayscale: 100, sepia: 0, hue: 0, extraSat: 0, extraCon: 6, extraBri: 0 },
];
export const ASPECTOS = [
  { id: 'free', label: 'Livre' }, { id: '1:1', label: '1:1' }, { id: '4:5', label: '4:5' }, { id: '9:16', label: '9:16' }, { id: '16:9', label: '16:9' },
];
export const MAX_SAIDA = 2048;       // maior lado da foto final, em px (igual ao compressImage do vanilla)
export const MAX_TRABALHO = 1280;    // cópia reduzida usada no preview (rápido mesmo com fotos de 12 MP)
export const MAX_ORIGEM_EXPORT = 3200;
export const MAX_ZOOM = 3;

export const estadoInicial = () => ({ rotation: 0, flip: false, aspect: 'free', zoom: 1, cx: 0.5, cy: 0.5, preset: 'original', presetAmt: 100, brightness: 0, contrast: 0, saturation: 0 });

// ── Filtro ────────────────────────────────────────────────────────────────────────────────────────────────────
export function filtroValores(st) {
  const preset = PRESETS.find((p) => p.key === st.preset) || PRESETS[0];
  const k = (st.presetAmt == null ? 100 : st.presetAmt) / 100;
  return {
    bri: Math.max(0, 100 + st.brightness + preset.extraBri * k),
    con: Math.max(0, 100 + st.contrast + preset.extraCon * k),
    sat: Math.max(0, 100 + st.saturation + preset.extraSat * k),
    gray: preset.grayscale * k, sepia: preset.sepia * k, hue: preset.hue * k,
  };
}
export function filtroCss(st) {
  const f = filtroValores(st);
  return `brightness(${f.bri.toFixed(1)}%) contrast(${f.con.toFixed(1)}%) saturate(${f.sat.toFixed(1)}%) grayscale(${f.gray.toFixed(1)}%) sepia(${f.sepia.toFixed(1)}%) hue-rotate(${f.hue.toFixed(1)}deg)`;
}

// Desenha (e filtra) uma região de `src`. Usa ctx.filter quando existe; senão (Safari antigo) faz as contas pixel a pixel.
export function desenharFiltrado(ctx, src, sx, sy, sw, sh, dw, dh, st, semFiltro) {
  if (typeof ctx.filter === 'string') {
    ctx.save(); ctx.filter = semFiltro ? 'none' : filtroCss(st); ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh); ctx.restore(); return;
  }
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
  if (semFiltro) return;
  const f = filtroValores(st), img = ctx.getImageData(0, 0, dw, dh), d = img.data;
  const b = f.bri / 100, c = f.con / 100, s = f.sat / 100, g = f.gray / 100, se = f.sepia / 100;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * b, gg = d[i + 1] * b, bl = d[i + 2] * b;
    r = (r - 128) * c + 128; gg = (gg - 128) * c + 128; bl = (bl - 128) * c + 128;
    const l = 0.299 * r + 0.587 * gg + 0.114 * bl;
    r = l + (r - l) * s; gg = l + (gg - l) * s; bl = l + (bl - l) * s;
    if (g) { const l2 = 0.299 * r + 0.587 * gg + 0.114 * bl; r += (l2 - r) * g; gg += (l2 - gg) * g; bl += (l2 - bl) * g; }
    if (se) { const tr = 0.393 * r + 0.769 * gg + 0.189 * bl, tg = 0.349 * r + 0.686 * gg + 0.168 * bl, tb = 0.272 * r + 0.534 * gg + 0.131 * bl; r += (tr - r) * se; gg += (tg - gg) * se; bl += (tb - bl) * se; }
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r; d[i + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg; d[i + 2] = bl < 0 ? 0 : bl > 255 ? 255 : bl;
  }
  ctx.putImageData(img, 0, 0);
}

// ── Geometria ─────────────────────────────────────────────────────────────────────────────────────────────────
// Canvas com a imagem já rodada e espelhada (sem corte nem filtro).
export function canvasRodado(src, st) {
  const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
  const r90 = st.rotation % 180 !== 0, w = r90 ? sh : sw, h = r90 ? sw : sh;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.translate(w / 2, h / 2); ctx.rotate((st.rotation * Math.PI) / 180);
  if (st.flip) ctx.scale(-1, 1);
  ctx.drawImage(src, -sw / 2, -sh / 2);
  return c;
}

// Rectângulo de corte em coordenadas da imagem rodada (iw×ih), respeitando proporção, zoom e o centro escolhido ao arrastar.
export function retanguloCorte(st, iw, ih) {
  let bw = iw, bh = ih;
  if (st.aspect !== 'free') {
    const [aw, ah] = st.aspect.split(':').map(Number), r = aw / ah;
    bw = iw; bh = iw / r;
    if (bh > ih) { bh = ih; bw = ih * r; }
  }
  const w = bw / st.zoom, h = bh / st.zoom;
  return { x: Math.max(0, Math.min(iw - w, st.cx * iw - w / 2)), y: Math.max(0, Math.min(ih - h, st.cy * ih - h / 2)), w, h };
}
// Devolve o centro (0–1) já dentro dos limites possíveis (evita "buracos" ao dar zoom out).
export function centroLimitado(st, iw, ih) {
  const r = retanguloCorte(st, iw, ih);
  return { cx: (r.x + r.w / 2) / iw, cy: (r.y + r.h / 2) / ih };
}

// Exporta a partir da foto ORIGINAL (não da cópia de trabalho), com tecto de memória para telemóveis modestos. Devolve um Blob JPEG.
export function exportarImagem(img, st) {
  const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
  const k = Math.min(1, MAX_ORIGEM_EXPORT / Math.max(nw, nh));
  let src = img;
  if (k < 1) { const c = document.createElement('canvas'); c.width = Math.round(nw * k); c.height = Math.round(nh * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); src = c; }
  const rot = canvasRodado(src, st), crop = retanguloCorte(st, rot.width, rot.height);
  const esc = Math.min(1, MAX_SAIDA / Math.max(crop.w, crop.h));
  const out = document.createElement('canvas'); out.width = Math.max(1, Math.round(crop.w * esc)); out.height = Math.max(1, Math.round(crop.h * esc));
  const ctx = out.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  desenharFiltrado(ctx, rot, crop.x, crop.y, crop.w, crop.h, out.width, out.height, st, false);
  return new Promise((res) => out.toBlob(res, 'image/jpeg', 0.95));
}

// ── Histórico (desfazer/refazer) ──────────────────────────────────────────────────────────────────────────────
// Porta de Bazares.EditHistory. `getEstado` devolve uma cópia do estado actual; `push()` guarda um ponto (só se mudou).
export function criarHistorico(estadoInicialSnap, limite = 30) {
  let pilha = [estadoInicialSnap], i = 0;
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  return {
    push(snap) { if (igual(pilha[i], snap)) return false; pilha = pilha.slice(0, i + 1); pilha.push(snap); if (pilha.length > limite) pilha.shift(); else i++; return true; },
    undo() { if (i <= 0) return null; i--; return pilha[i]; },
    redo() { if (i >= pilha.length - 1) return null; i++; return pilha[i]; },
    canUndo: () => i > 0, canRedo: () => i < pilha.length - 1,
  };
}
