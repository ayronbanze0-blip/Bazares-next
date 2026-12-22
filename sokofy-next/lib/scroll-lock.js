// Bloqueio de scroll partilhado (porta de Bazares.ScrollLock, core.js).
// Contador em vez de true/false: camadas empilham (um diálogo por cima de uma folha) e só destranca quando a ÚLTIMA fecha.
// Mesmas marcas do vanilla (`html{overflow:hidden}` + `body.bz-scroll-locked`) para o CSS partilhado (styles/vanilla/shared.css) continuar a servir.
let n = 0;
const html = () => (typeof document !== 'undefined' ? document.documentElement : null);

export function bloquear() {
  if (typeof document === 'undefined') return;
  n++;
  if (n === 1) { html().style.overflow = 'hidden'; document.body.classList.add('bz-scroll-locked'); }
}
export function libertar() {
  if (typeof document === 'undefined' || n === 0) return;
  n--;
  if (n === 0) { html().style.overflow = ''; document.body.classList.remove('bz-scroll-locked'); }
}
// Rede de segurança: ao sair de uma página com algo ainda trancado, nunca deixar o scroll preso na seguinte.
export function repor() {
  n = 0;
  if (typeof document === 'undefined') return;
  html().style.overflow = ''; document.body.classList.remove('bz-scroll-locked');
}
export const activo = () => n > 0;

const ScrollLock = { lock: bloquear, unlock: libertar, reset: repor, get active() { return n > 0; } };
export default ScrollLock;
