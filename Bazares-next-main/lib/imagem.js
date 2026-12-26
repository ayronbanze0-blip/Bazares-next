// WebP no envio é opcional (NEXT_PUBLIC_UPLOAD_WEBP=1): só ligar depois de confirmar que o backend aceita image/webp. Na entrega, cld() já pede f_auto (WebP/AVIF conforme o browser).
const WEBP = process.env.NEXT_PUBLIC_UPLOAD_WEBP === '1';
// Comprime no telemóvel antes de enviar: o mais leve possível SEM diferença visível.
//  · reduz o lado maior para `max` px em passos, com suavização de alta qualidade (um só passo desfoca e serrilha);
//  · em vez de uma qualidade fixa, procura a mais baixa que ainda é visualmente igual à fotografia redimensionada (SSIM);
//  · não volta a comprimir um JPEG/WebP que já está leve e no tamanho certo (cada recompressão perde detalhe);
//  · mantém a transparência de logótipos PNG/WebP.
// Q_MAX é a qualidade de partida do vanilla (0,86): o resultado nunca pesa mais do que lá. Tecto de 1,5 MB, como no vanilla.
const Q_MIN = 0.72, Q_MAX = 0.86, MAX_BYTES = 1.5 * 1048576, Q_CHAO = 0.62;
export const SSIM_MEDIO = 0.985, SSIM_PIOR = 0.955; // média dos blocos 8×8 e percentil 5 (protege texto e contornos)

function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function desenhar(ctx, src, w, h) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, w, h); }

export function redimensionar(src, sw, sh, w, h) {
  let cur = src;
  while (sw > w * 2 && sh > h * 2) { sw = Math.max(w, Math.ceil(sw / 2)); sh = Math.max(h, Math.ceil(sh / 2)); const c = tela(sw, sh); desenhar(c.getContext('2d'), cur, sw, sh); cur = c; }
  const c = tela(w, h); desenhar(c.getContext('2d', { willReadFrequently: true }), cur, w, h); return c;
}

// SSIM da luminância em blocos 8×8. Recebe dois arrays RGBA do mesmo tamanho; devolve { medio, pior }.
export function semelhanca(a, b, w, h) {
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2, notas = [];
  for (let y = 0; y + 8 <= h; y += 8) for (let x = 0; x + 8 <= w; x += 8) {
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let j = 0; j < 8; j++) for (let i = 0, p = ((y + j) * w + x) * 4; i < 8; i++, p += 4) {
      const u = 0.299 * a[p] + 0.587 * a[p + 1] + 0.114 * a[p + 2], v = 0.299 * b[p] + 0.587 * b[p + 1] + 0.114 * b[p + 2];
      sa += u; sb += v; saa += u * u; sbb += v * v; sab += u * v;
    }
    const ma = sa / 64, mb = sb / 64, va = saa / 64 - ma * ma, vb = sbb / 64 - mb * mb, cov = sab / 64 - ma * mb;
    notas.push(((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)));
  }
  if (!notas.length) return { medio: 1, pior: 1 };
  notas.sort((m, n) => m - n);
  return { medio: notas.reduce((t, n) => t + n, 0) / notas.length, pior: notas[Math.floor(notas.length * 0.05)] };
}

const paraBlob = (c, tipo, q) => new Promise((r) => c.toBlob(r, tipo, q));

async function maisLeveSemPerdaVisivel(c, tipo) {
  const { width: w, height: h } = c, ref = c.getContext('2d').getImageData(0, 0, w, h).data;
  const prova = tela(w, h), ctx = prova.getContext('2d', { willReadFrequently: true });
  let lo = Q_MIN, hi = Q_MAX, melhor = null;
  for (let i = 0; i < 5; i++) {
    const q = i === 0 ? 0.8 : (lo + hi) / 2;
    const blob = await paraBlob(c, tipo, q); if (!blob) return null;
    const bmp = await createImageBitmap(blob); ctx.drawImage(bmp, 0, 0); bmp.close?.();
    const s = semelhanca(ref, ctx.getImageData(0, 0, w, h).data, w, h);
    if (s.medio >= SSIM_MEDIO && s.pior >= SSIM_PIOR) { melhor = blob; hi = q; } else lo = q;
  }
  let q = Q_MAX, blob = melhor || await paraBlob(c, tipo, q);
  if (melhor) q = hi;
  while (blob && blob.size > MAX_BYTES && q > Q_CHAO) { q = Math.max(Q_CHAO, q - 0.06); blob = await paraBlob(c, tipo, q); }
  return blob;
}

export async function comprimir(file, max = 1600) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const reduz = w !== bmp.width || h !== bmp.height;
    if (!reduz && (file.size < 350 * 1024 || (/jpe?g|webp/.test(file.type) && file.size <= 1.5 * 1048576))) { bmp.close?.(); return file; }
    const c = redimensionar(bmp, bmp.width, bmp.height, w, h); bmp.close?.();
    const ctx = c.getContext('2d');
    let transparente = false;
    if (file.type !== 'image/jpeg') { const d = ctx.getImageData(0, 0, w, h).data; for (let p = 3; p < d.length; p += 4) if (d[p] < 250) { transparente = true; break; } }
    let blob;
    if (transparente) blob = await paraBlob(c, WEBP ? 'image/webp' : 'image/png', 0.92);
    else {
      ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
      blob = await maisLeveSemPerdaVisivel(c, WEBP ? 'image/webp' : 'image/jpeg');
      if (WEBP && blob?.type !== 'image/webp') blob = await maisLeveSemPerdaVisivel(c, 'image/jpeg'); // browser sem WebP no canvas
    }
    if (!blob || (!reduz && blob.size >= file.size)) return file;
    const ext = blob.type === 'image/webp' ? '.webp' : blob.type === 'image/png' ? '.png' : '.jpg';
    return new File([blob], file.name.replace(/\.\w+$/, '') + ext, { type: blob.type });
  } catch { return file; }
}

// Validação de uploads no cliente (o backend valida sempre; isto poupa tempo e dados móveis): tipo permitido, tamanho e assinatura real
// do ficheiro (um .exe renomeado para .jpg é recusado). Devolve '' se estiver bem, ou a mensagem de erro.
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export async function validarImagem(file, maxMB = 15) {
  if (!file || !TIPOS.includes(file.type)) return `"${file?.name || 'Ficheiro'}": use JPG, PNG, WebP ou GIF.`;
  if (file.size > maxMB * 1048576) return `"${file.name}" tem mais de ${maxMB} MB.`;
  try {
    const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const ascii = (i, n) => String.fromCharCode(...b.slice(i, i + n));
    const ok = (b[0] === 0xFF && b[1] === 0xD8) || ascii(1, 3) === 'PNG' || ascii(0, 3) === 'GIF' || (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP');
    if (!ok) return `"${file.name}" não parece ser uma imagem válida.`;
  } catch {}
  return '';
}
