'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { activo } from '@/lib/scroll-lock';
import { haCamadas } from '@/lib/camadas';

// Porta de Bazares.BodyGuard (core.js) — regra "body nunca partido" de IDENTIDADE-SOKOFY.md:
//  1. cura o body preso (overflow/position:fixed deixados por um overlay que não fechou bem) ao navegar, ao voltar do fundo e ao restaurar da cache,
//     SÓ quando não há nenhuma camada, modal, gaveta ou ecrã inteiro aberto;
//  2. se a página ficar mais larga que o ecrã, regista o elemento culpado em window.__bzWide (consola + Sentry). Corrige-se o elemento, não se esconde.
const sleep = (fn, ms) => setTimeout(fn, ms);
let larguraPara = '';

function curar() {
  const b = document.body, h = document.documentElement; if (!b) return;
  const aberto = activo() || haCamadas() || b.classList.contains('sidebar-open') || b.classList.contains('reels-fullscreen') || document.querySelector('.modal-bd,.drawer-bd,.sheet-bd,[data-ecra-inteiro]');
  if (aberto) return;
  if (b.style.overflow) b.style.overflow = '';
  if (h.style.overflow) h.style.overflow = '';
  if (b.style.position === 'fixed') { const top = parseInt(b.style.top || '0', 10) || 0; b.style.position = ''; b.style.top = ''; b.style.width = ''; if (top) window.scrollTo(0, -top); }
  b.classList.remove('bz-scroll-locked');
}

function culpados() {
  const vw = window.innerWidth + 1, hit = [], todos = document.body.getElementsByTagName('*');
  for (let i = 0; i < todos.length && i < 4000 && hit.length < 3; i++) {
    const el = todos[i];
    if (el.closest('[style*="overflow-x"],.scroll-x,.hs,.tabs-scroll')) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > vw && getComputedStyle(el).position !== 'fixed') hit.push(el);
  }
  return hit;
}

function medirLargura() {
  const h = document.documentElement;
  // html/body têm overflow-x:clip (corta o excesso), por isso mede-se o body e não só o html
  if (Math.max(h.scrollWidth, document.body.scrollWidth) <= window.innerWidth + 1) return;
  const chave = location.pathname; if (larguraPara === chave) return; larguraPara = chave;
  const info = { page: chave, vw: window.innerWidth, sw: Math.max(h.scrollWidth, document.body.scrollWidth), els: culpados().map((e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : '') + (typeof e.className === 'string' && e.className.trim() ? `.${e.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '')) };
  window.__bzWide = info;
  try { console.warn('[body-wide] a página é mais larga que o ecrã', info); } catch {}
  try { window.Sentry?.captureMessage?.(`body-wide ${chave}`, { level: 'warning', extra: info }); } catch {}
}
const ocioso = (fn) => { try { if (window.requestIdleCallback) { window.requestIdleCallback(fn, { timeout: 3000 }); return; } } catch {} sleep(fn, 0); };

export default function BodyGuard() {
  const rota = usePathname();
  useEffect(() => { const a = sleep(curar, 250), b = sleep(() => ocioso(medirLargura), 1200); return () => { clearTimeout(a); clearTimeout(b); }; }, [rota]);
  useEffect(() => {
    const pageshow = (e) => { if (e.persisted) sleep(curar, 100); };
    const vis = () => { if (!document.hidden) sleep(curar, 150); };
    addEventListener('pageshow', pageshow); document.addEventListener('visibilitychange', vis);
    return () => { removeEventListener('pageshow', pageshow); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return null;
}
