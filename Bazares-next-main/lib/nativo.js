// Comportamentos de app do vanilla: sem selecção/arrasto/menu do sistema, avisos de validação próprios,
// html.tb-scrolled (sombra da barra) e html.is-scrolling (pausa animações). Devolve a função que desliga tudo.
import { avisar } from './avisos';

const PERMITE = 'input,textarea,[contenteditable="true"],[contenteditable=""],.allow-select,.allow-ctx';
const permitido = (n) => !!(n && (n.nodeType === 1 ? n : n.parentElement)?.closest?.(PERMITE));
export const emApp = () => !!(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone || window.Capacitor?.isNativePlatform?.());

export function ligarNativo() {
  const raiz = document.documentElement, desligar = [];
  const ouvir = (alvo, ev, fn, opts) => { alvo.addEventListener(ev, fn, opts); desligar.push(() => alvo.removeEventListener(ev, fn, opts)); };

  // No computador (rato) a selecção e o botão direito continuam a funcionar como num site.
  if (emApp() || window.matchMedia?.('(pointer: coarse)').matches) {
    const travar = (e) => { if (!permitido(e.target)) e.preventDefault(); };
    ouvir(document, 'selectstart', travar, true);
    ouvir(document, 'dragstart', travar, true);
    ouvir(document, 'contextmenu', travar, true);
    ouvir(document, 'selectionchange', () => {
      if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) return;
      const s = window.getSelection?.();
      if (s && !s.isCollapsed && !permitido(s.anchorNode)) s.removeAllRanges();
    });
  }

  let avisado = false;
  ouvir(document, 'invalid', (e) => {
    e.preventDefault();
    const el = e.target; if (!el?.closest) return;
    const fg = el.closest('.fg') || el.parentElement;
    fg?.classList.add('has-err');
    el.addEventListener('input', () => fg?.classList.remove('has-err'), { once: true });
    if (avisado) return;
    avisado = true; setTimeout(() => { avisado = false; }, 600);
    const lab = (fg?.querySelector('label')?.textContent || el.getAttribute('placeholder') || '').replace('*', '').trim();
    avisar(el.validity?.typeMismatch ? `Verifique o formato de ${lab || 'este campo'}.` : lab ? `Preencha: ${lab}.` : 'Preencha os campos obrigatórios.', 'warn');
    el.focus({ preventScroll: false });
  }, true);

  let quadro = false, t = 0;
  const topo = () => { quadro = false; raiz.classList.toggle('tb-scrolled', (window.scrollY || raiz.scrollTop || 0) > 4); };
  ouvir(window, 'scroll', () => { if (!quadro) { quadro = true; requestAnimationFrame(topo); } }, { passive: true });
  ouvir(document, 'scroll', () => { raiz.classList.add('is-scrolling'); clearTimeout(t); t = setTimeout(() => raiz.classList.remove('is-scrolling'), 150); }, { passive: true, capture: true });
  topo();

  return () => { clearTimeout(t); raiz.classList.remove('is-scrolling'); desligar.forEach((f) => f()); };
}
