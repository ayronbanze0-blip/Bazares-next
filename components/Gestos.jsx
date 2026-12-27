'use client';
import { emApp, ligarNativo } from '@/lib/nativo';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ligarGestosSociais } from '@/lib/gestos-sociais';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import FolhaPartilhar from '@/components/social/FolhaPartilhar';
import { haCamadas } from '@/lib/camadas';
import { haptico } from '@/lib/haptico';
import { avisar } from '@/lib/avisos';
import { copiarLigacao } from '@/lib/partilhar';

// Gestos globais do vanilla: puxar para actualizar, deslizar da borda para voltar,
// premir um cartão de produto para o menu rápido e realce no toque.
const SEM_PUXAR = /\/(reels|chat|entrar|registar|recuperar|verificar|checkout|historias|admin|novo|nova|editar)(\/|$)/;
const BLOQUEIA = 'input,textarea,select,[contenteditable],canvas,video,[data-no-ptr],[role=dialog],.sheet-bd';
const PREMIVEL = 'a,button,[role=button],.p-card,.sheet-item';

export default function Gestos() {
  const router = useRouter(), caminho = usePathname();
  const rota = useRef(caminho), sujo = useRef(false), ind = useRef(null), [menu, setMenu] = useState(null), [partilha, setPartilha] = useState(null);
  useEffect(() => { rota.current = caminho; sujo.current = false; setMenu(null); setPartilha(null); }, [caminho]);

  useEffect(() => ligarGestosSociais(), []);
  useEffect(() => ligarNativo(), []);
  useEffect(() => { // computador: "/" abre a pesquisa
    const tecla = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || haCamadas() || e.target.closest?.('input,textarea,select,[contenteditable],[role=dialog]')) return;
      e.preventDefault(); router.push('/pesquisa');
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [router]);
  useEffect(() => { document.body.classList.remove('bn-escondida'); }, [caminho]);

  useEffect(() => {
    let g = null, tm = null, premido = null, longoEm = 0, origem = { x: 0, y: 0 };
    const largar = () => { clearTimeout(tm); premido?.classList.remove('bz-press'); premido = null; };
    const repor = () => { const i = ind.current; if (i) { i.classList.remove('ptr-show', 'ptr-ready'); i.style.transform = 'translate(-50%,-60px)'; } };
    const voltarMain = (m) => { m.style.transition = 'transform .2s ease'; m.style.transform = ''; setTimeout(() => { m.style.transition = ''; m.style.boxShadow = ''; }, 220); };

    const ini = (e) => {
      largar(); g = null;
      if (e.touches.length !== 1) return;
      const t = e.touches[0], alvo = e.target.closest ? e.target : null; if (!alvo) return;
      origem = { x: t.clientX, y: t.clientY };
      premido = alvo.closest(PREMIVEL); premido?.classList.add('bz-press');
      if (haCamadas() || document.querySelector('[role=dialog]')) return;
      const cartao = alvo.closest('.p-card');
      if (cartao && !alvo.closest('button,input,select')) {
        tm = setTimeout(() => {
          largar(); g = null; longoEm = Date.now(); haptico('Medium');
          const a = cartao.matches('a') ? cartao : cartao.querySelector('a');
          if (a) setMenu({ href: a.getAttribute('href'), nome: cartao.querySelector('.p-name')?.textContent || 'Produto', favorito: cartao.querySelector('.p-fav') });
        }, 480);
      }
      const main = document.getElementById('main'), x = t.clientX, y = t.clientY;
      if (x <= 22 && emApp() && main && rota.current !== '/' && window.history.length > 1 && !sujo.current) g = { tipo: 'borda', x, y, d: 0, main, activo: false };
      else if (window.scrollY <= 0 && !SEM_PUXAR.test(rota.current) && !alvo.closest(BLOQUEIA)) {
        for (let n = alvo; n && n !== document.body; n = n.parentElement) if (n.scrollTop > 0) return;
        g = { tipo: 'puxar', x, y, d: 0, activo: false, pronto: false };
      }
    };
    const mov = (e) => {
      const t = e.touches[0];
      if (Math.abs(t.clientX - origem.x) > 10 || Math.abs(t.clientY - origem.y) > 10) largar();
      if (!g) return;
      const dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (g.tipo === 'borda') {
        if (!g.activo) {
          if (Math.abs(dy) > Math.max(18, dx * 0.6)) { g = null; return; }
          if (dx < 10) return;
          g.activo = true; g.main.style.transition = 'none'; g.main.style.boxShadow = '-12px 0 28px rgba(0,0,0,.2)';
        }
        g.d = Math.max(0, dx); g.main.style.transform = `translateX(${g.d}px)`;
      } else {
        if (!g.activo && Math.abs(dx) > Math.abs(dy)) { g = null; return; }
        if (dy <= 0 || window.scrollY > 0) { repor(); g.pronto = false; return; }
        g.activo = true; const dist = Math.min(dy * 0.5, 96), pronto = dist >= 64;
        if (pronto && !g.pronto) haptico();
        g.pronto = pronto;
        const i = ind.current; if (!i) return;
        i.classList.add('ptr-show'); i.classList.toggle('ptr-ready', pronto);
        i.style.transform = `translate(-50%,${-60 + dist}px)`; i.style.setProperty('--ptr-p', String(Math.min(1, dist / 64)));
      }
    };
    const fim = (e) => {
      largar(); const a = g; g = null;
      if (longoEm && Date.now() - longoEm < 2000 && e.cancelable) e.preventDefault(); // não abre o produto depois de premir
      if (!a?.activo) return;
      const cancelado = e.type === 'touchcancel';
      if (a.tipo === 'borda') {
        if (cancelado || a.d < Math.min(130, window.innerWidth * 0.33)) return voltarMain(a.main);
        a.main.style.transition = 'transform .17s ease'; a.main.style.transform = 'translateX(100%)';
        setTimeout(() => { router.back(); setTimeout(() => voltarMain(a.main), 120); }, 170);
      } else if (a.pronto && !cancelado) {
        const i = ind.current; i?.classList.add('ptr-loading'); if (i) i.style.transform = 'translate(-50%,-6px)';
        window.dispatchEvent(new Event('sokofy:actualizar'));
        setTimeout(() => { i?.classList.remove('ptr-loading'); repor(); }, 800);
      } else repor();
    };
    const menuNativo = (e) => { if (e.target.closest?.('.p-card')) e.preventDefault(); };
    const clique = (e) => { if (longoEm && Date.now() - longoEm < 900 && e.target.closest?.('.p-card')) { e.preventDefault(); e.stopPropagation(); longoEm = 0; } };
    const escreveu = () => { sujo.current = true; };
    const d = document, p = { passive: true };
    d.addEventListener('touchstart', ini, p); d.addEventListener('touchmove', mov, p);
    d.addEventListener('touchend', fim, { passive: false }); d.addEventListener('touchcancel', fim, p);
    d.addEventListener('contextmenu', menuNativo); d.addEventListener('click', clique, true); d.addEventListener('input', escreveu, true);
    return () => {
      largar();
      d.removeEventListener('touchstart', ini); d.removeEventListener('touchmove', mov); d.removeEventListener('touchend', fim); d.removeEventListener('touchcancel', fim);
      d.removeEventListener('contextmenu', menuNativo); d.removeEventListener('click', clique, true); d.removeEventListener('input', escreveu, true);
    };
  }, [router]);

  const url = () => new URL(menu.href, window.location.origin).href;
  const item = (ico, texto, run) => <button type="button" className="sheet-item" onClick={() => { setMenu(null); run(); }}><Icone n={ico} s={19} w={1.8} /> <span className="sheet-item-label">{texto}</span></button>;
  return (
    <>
      <div ref={ind} className="ptr-indicator" aria-hidden="true" style={{ transform: 'translate(-50%,-60px)' }}>
        <svg className="ptr-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
        <svg className="ptr-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M21 12a9 9 0 1 1-9-9"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur=".7s" repeatCount="indefinite" /></path></svg>
      </div>
      {menu && (
        <Camada titulo={menu.nome} fechar={() => setMenu(null)}>
          <div className="sheet-list">
            {item('eye', 'Ver produto', () => router.push(menu.href))}
            {menu.favorito && item('heart', 'Guardar / remover dos favoritos', () => menu.favorito.click())}
            {item('share', 'Partilhar', () => setPartilha({ titulo: menu.nome, url: url() }))}
            {item('link', 'Copiar ligação', () => Promise.resolve(copiarLigacao(url())).catch(() => avisar('Não foi possível copiar.', 'err')))}
          </div>
        </Camada>
      )}
      {partilha && <FolhaPartilhar url={partilha.url} titulo={partilha.titulo} fechar={() => setPartilha(null)} />}
    </>
  );
}
