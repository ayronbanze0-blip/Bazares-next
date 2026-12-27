'use client';
import { tocar } from '@/lib/sfx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { enfileirar } from '@/lib/fila-acoes';
import { REACTIONS, reacaoPorValor, selo } from '@/lib/reacoes';

const vibrar = () => { try { navigator.vibrate?.(8); } catch {} };

export function Glifo({ valor, tamanho = 20, vivo = false }) {
  if (!reacaoPorValor(valor)) return <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-10-9.3C0.3 7.8 1.8 4 5.6 3.4 8 3 10 4 12 6.5 14 4 16 3 18.4 3.4 22.2 4 23.7 7.8 22 11.2 19.5 15.9 12 20.5 12 20.5Z" /></svg>;
  return <span className={`rx-emoji rx-anim-${valor}${vivo ? ' rx-live' : ''}`} style={{ fontSize: tamanho }} dangerouslySetInnerHTML={{ __html: selo(valor, tamanho) }} />;
}

// Estado da reacção de um conteúdo (POST /feed/:tipo/:id/react). Optimista, com reposição se o servidor recusar.
export function useReaccao(tipo, id, meuInicial, totalInicial, pedirLogin) {
  const { logado } = useSession();
  const [meu, setMeu] = useState(Number(meuInicial) || 0);
  const [total, setTotal] = useState(Number(totalInicial) || 0);
  const estado = useRef({ meu: Number(meuInicial) || 0, total: Number(totalInicial) || 0 });
  const aplicar = (m, t) => { estado.current = { meu: m, total: t }; setMeu(m); setTotal(t); };
  // Mesmo valor = retira; valor diferente = troca. `soAdicionar` (duplo toque) nunca retira.
  const reagir = useCallback(async (valor = 1, soAdicionar = false) => {
    if (!logado) return pedirLogin?.();
    const antes = estado.current;
    if (soAdicionar && antes.meu) return;
    const novo = antes.meu === valor ? 0 : valor;
    tocar(novo ? 'like' : 'unlike');
    aplicar(novo, Math.max(0, antes.total + (novo ? 1 : 0) - (antes.meu ? 1 : 0)));
    const corpo = { value: valor };
    try {
      const d = (await request('POST', `/feed/${tipo}/${encodeURIComponent(id)}/react`, { body: corpo }))?.data || {};
      aplicar(d.myReaction !== undefined ? Number(d.myReaction) || 0 : estado.current.meu, d.likeCount != null ? Number(d.likeCount) : estado.current.total);
    } catch (e) {
      if (e?.networkError) { enfileirar(`react:${tipo}-${id}`, 'react', { tipo, id, value: valor }, 'reacção'); avisar('Sem ligação — a reacção vai ser enviada quando a internet voltar.', 'warn', 4000); }
      else { aplicar(antes.meu, antes.total); avisar(e?.message || 'Não foi possível reagir.', 'err'); }
    }
  }, [tipo, id, logado, pedirLogin]);
  return { meu, total, reagir };
}

// Toque = Adoro; premir 420 ms = selector com as 7 reacções (reactionPressStart do vanilla).
export function usePressaoReaccao(reagir) {
  const [menu, setMenu] = useState(null);
  const t = useRef(null), longa = useRef(false);
  const fim = () => clearTimeout(t.current);
  useEffect(() => fim, []);
  useEffect(() => {
    if (!menu) return;
    const fechar = () => setMenu(null);
    const a = setTimeout(() => document.addEventListener('click', fechar, { once: true }), 0);
    const b = setTimeout(fechar, 5000);
    return () => { clearTimeout(a); clearTimeout(b); document.removeEventListener('click', fechar); };
  }, [menu]);
  const props = {
    onPointerDown: (e) => {
      e.stopPropagation(); fim(); longa.current = false;
      const alvo = e.currentTarget;
      t.current = setTimeout(() => {
        longa.current = true; vibrar();
        const r = alvo.getBoundingClientRect(), largura = REACTIONS.length * 52 + 16;
        setMenu({ left: Math.min(Math.max(8, r.left - 8), window.innerWidth - largura - 8), top: Math.max(8, r.top - 72) });
      }, 420);
    },
    onPointerUp: fim, onPointerLeave: fim, onPointerCancel: fim,
    onContextMenu: (e) => e.preventDefault(),
    onClick: (e) => { e.stopPropagation(); if (longa.current) { longa.current = false; return; } vibrar(); reagir(1); },
  };
  const selector = menu && createPortal(
    <div id="reaction-picker-root" className="fc-reaction-picker on" style={{ ...menu, zIndex: 100002 }}>
      {REACTIONS.map((r) => <button key={r.value} type="button" className="fc-reaction-opt" title={r.label} aria-label={r.label} onClick={(e) => { e.stopPropagation(); setMenu(null); longa.current = false; reagir(r.value); }}><Glifo valor={r.value} tamanho={34} /></button>)}
    </div>, document.body);
  return { props, selector };
}

export function Explosao({ chave, valor = 1 }) {
  const [ver, setVer] = useState(false);
  useEffect(() => { if (chave) setVer(true); }, [chave]);
  if (!ver) return null;
  return <div key={chave} className="heart-burst" onAnimationEnd={() => setVer(false)}><Glifo valor={valor || 1} tamanho={84} vivo /></div>;
}
