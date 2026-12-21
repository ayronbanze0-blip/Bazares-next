// WebP no envio é opcional (NEXT_PUBLIC_UPLOAD_WEBP=1): só ligar depois de confirmar que o backend aceita image/webp. Na entrega, cld() já pede f_auto (WebP/AVIF conforme o browser).
const WEBP = process.env.NEXT_PUBLIC_UPLOAD_WEBP === '1';
// Comprime no telemóvel antes de enviar (mesma ideia do compressImage do vanilla): lado maior 1600 px, JPEG 82 %.
export async function comprimir(file, max = 1600, q = 0.82) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    let blob = WEBP ? await new Promise((r) => c.toBlob(r, 'image/webp', q)) : null;
    if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', q)); // browser sem WebP no canvas → JPEG
    const ext = blob?.type === 'image/webp' ? '.webp' : '.jpg';
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + ext, { type: blob.type }) : file;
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
