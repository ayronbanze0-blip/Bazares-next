// Efeitos do carrinho (bzCartFly, bzCartBump, pulseSuccess).
import { tocar } from './sfx';
import { haptico } from './haptico';

const semMovimento = () => window.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
function reanimar(el, classe) { if (!el) return; el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe); }

export function voarParaCarrinho(origem) {
  const alvo = document.querySelector('.tb-cart-btn');
  if (!origem || !alvo || semMovimento()) return;
  const a = origem.getBoundingClientRect(), b = alvo.getBoundingClientRect();
  const x0 = a.left + a.width / 2 - 17, y0 = a.top + a.height / 2 - 17, x1 = b.left + b.width / 2 - 17, y1 = b.top + b.height / 2 - 17;
  const d = document.createElement('div');
  d.className = 'bz-fly';
  d.style.transform = `translate(${x0}px,${y0}px)`;
  d.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>';
  document.body.appendChild(d);
  if (!d.animate) return d.remove();
  d.animate([
    { transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1 },
    { transform: `translate(${x0 + (x1 - x0) * 0.5}px,${Math.min(y0, y1) - 70}px) scale(1.2)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${x1}px,${y1}px) scale(.3)`, opacity: 0.7 },
  ], { duration: 720, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => d.remove();
}
export function efeitoCarrinho(botao) {
  tocar('cart'); haptico();
  reanimar(botao, 'pulse-success');
  voarParaCarrinho(botao);
}
export const saltarContador = () => setTimeout(() => reanimar(document.getElementById('tb-cart-count'), 'bz-bump'), 60);
