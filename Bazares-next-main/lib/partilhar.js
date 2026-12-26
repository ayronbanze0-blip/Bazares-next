import { avisar } from './avisos';

export const origemPublica = () => process.env.NEXT_PUBLIC_SITE_URL || (typeof location !== 'undefined' ? location.origin : '');

export async function copiarLigacao(url) {
  try { await navigator.clipboard.writeText(url); avisar('Ligação copiada.', 'ok'); }
  catch { avisar('Não foi possível copiar.', 'err'); }
}
// Partilha nativa do telemóvel; sem ela, copia a ligação.
export async function partilharLigacao(title, url) {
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
