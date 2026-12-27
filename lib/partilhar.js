import { avisar } from './avisos';

export const origemPublica = () => process.env.NEXT_PUBLIC_SITE_URL || (typeof location !== 'undefined' ? location.origin : '');

export async function copiarLigacao(url) {
  try { await navigator.clipboard.writeText(url); avisar('Ligação copiada.', 'ok'); }
  catch { avisar('Não foi possível copiar.', 'err'); }
}
// Partilha nativa do telemóvel; sem ela, copia a ligação.
export async function partilharLigacao(title, url) {
  try { // marca as visitas vindas de partilhas
    const u = new URL(url, origemPublica() || location.origin);
    if (u.origin === location.origin || u.origin === origemPublica()) { u.searchParams.set('utm_source', 'partilha'); u.searchParams.set('utm_medium', 'social'); url = u.href; }
  } catch {}
  try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  await copiarLigacao(url);
}
export async function guardarFoto(url) {
  try {
    const blob = await (await fetch(url)).blob(), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'sokofy.jpg'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch { window.open(url, '_blank', 'noopener'); }
}
// Partilhar o ficheiro da foto (shareImageUrl do vanilla).
export async function partilharFoto(url) {
  try {
    const blob = await (await fetch(url)).blob();
    const ficheiro = new File([blob], `sokofy.${(blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')}`, { type: blob.type || 'image/jpeg' });
    if (navigator.canShare?.({ files: [ficheiro] })) await navigator.share({ files: [ficheiro] });
    else avisar('Partilha não disponível neste dispositivo.', 'warn');
  } catch (e) { if (e?.name !== 'AbortError') avisar('Não foi possível partilhar a foto.', 'err'); }
}
