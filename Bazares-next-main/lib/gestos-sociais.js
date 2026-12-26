// Gestos à Instagram, Facebook e WhatsApp, ligados uma vez ao documento.
import { haCamadas } from '@/lib/camadas';
import { haptico } from '@/lib/haptico';

const ZOOM = '.fc-img-frame img,#main-img';
const ABAS = '.chat-filter-tabs,.mf-tabs,.fr-tabs,.nx-chips,.hm-tabs,.ps-tabs,.reel-tabs,.srch-tabs';
const SEM_ABAS = 'input,textarea,select,[contenteditable],canvas,[role=dialog],.sheet-bd,.fc-carousel,.reel-photo-stage,#main-img-wrap,.msg-row,.ci,.stories-bar,.reel-progress';

const rolaDeLado = (el) => {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
  }
  return false;
};

export function ligarGestosSociais() {
  const d = document;
  let pin = null, aba = null, ultimoY = window.scrollY;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
  const meio = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });

  const soltarPin = () => {
    if (!pin) return;
    const { el } = pin; pin = null;
    el.style.transition = 'transform .22s ease'; el.style.transform = '';
    setTimeout(() => { el.style.transition = ''; el.style.zIndex = ''; el.style.position = ''; d.body.classList.remove('a-ampliar'); }, 230);
  };
  const ini = (e) => {
    aba = null;
    const alvo = e.target.closest ? e.target : null; if (!alvo || haCamadas()) return;
    if (e.touches.length === 2) { // Instagram: beliscar amplia e a foto volta ao largar
      const el = alvo.closest(ZOOM); if (!el) return;
      const r = el.getBoundingClientRect(), m = meio(e.touches);
      el.style.position = 'relative'; el.style.zIndex = '1000';
      el.style.transformOrigin = `${m.x - r.left}px ${m.y - r.top}px`;
      d.body.classList.add('a-ampliar'); pin = { el, d0: dist(e.touches), m };
      return;
    }
    const t = e.touches[0];
    if (t.clientX <= 22 || alvo.closest(SEM_ABAS) || !alvo.closest('#main') || rolaDeLado(alvo)) return;
    aba = { x: t.clientX, y: t.clientY, t: Date.now() };
  };
  const mov = (e) => {
    if (pin && e.touches.length === 2) {
      if (e.cancelable) e.preventDefault();
      const k = Math.min(4, Math.max(1, dist(e.touches) / pin.d0)), m = meio(e.touches);
      pin.el.style.transform = `translate(${m.x - pin.m.x}px,${m.y - pin.m.y}px) scale(${k})`;
    } else if (e.touches.length > 1) aba = null;
  };
  const fim = (e) => {
    if (pin) return soltarPin();
    const a = aba; aba = null;
    if (!a || e.type === 'touchcancel' || haCamadas()) return;
    const t = e.changedTouches[0], dx = t.clientX - a.x, dy = t.clientY - a.y;
    if (Math.abs(dx) < 80 || Math.abs(dy) > Math.abs(dx) * 0.5 || Date.now() - a.t > 600) return;
    const barra = d.querySelector(`#main :is(${ABAS})`); if (!barra) return;
    const l = [...barra.querySelectorAll('button,a,[role=tab]')];
    const i = l.findIndex((b) => b.matches('[aria-selected=true],[aria-current=true],[aria-current=page],.on,.active'));
    const alvo = i < 0 ? null : l[i + (dx < 0 ? 1 : -1)]; // Facebook: deslizar passa de aba
    if (alvo) { haptico(); alvo.click(); alvo.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  };
  // Instagram: tocar na aba activa sobe ao topo; já no topo, actualiza.
  const clique = (e) => {
    if (!e.target.closest?.('.bn-item.active')) return;
    e.preventDefault(); e.stopPropagation(); haptico();
    if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'smooth' });
    else window.dispatchEvent(new Event('sokofy:actualizar'));
  };
  // A barra inferior esconde-se ao descer e volta ao subir.
  const rolar = () => {
    const y = window.scrollY, dy = y - ultimoY;
    if (Math.abs(dy) < 8) return;
    d.body.classList.toggle('bn-escondida', dy > 0 && y > 120); ultimoY = y;
  };

  const p = { passive: true };
  d.addEventListener('touchstart', ini, p); d.addEventListener('touchmove', mov, { passive: false });
  d.addEventListener('touchend', fim, p); d.addEventListener('touchcancel', fim, p);
  d.addEventListener('click', clique, true); window.addEventListener('scroll', rolar, p);
  return () => {
    d.removeEventListener('touchstart', ini); d.removeEventListener('touchmove', mov);
    d.removeEventListener('touchend', fim); d.removeEventListener('touchcancel', fim);
    d.removeEventListener('click', clique, true); window.removeEventListener('scroll', rolar);
    d.body.classList.remove('bn-escondida', 'a-ampliar');
  };
}
