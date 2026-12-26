'use client';
import { useEffect, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { chaveRota } from '@/lib/rota-css';

const usarEfeito = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Actualiza <html data-pg> antes de pintar, a cada navegação.
export default function RotaCss() {
  const caminho = usePathname();
  usarEfeito(() => { document.documentElement.dataset.pg = chaveRota(caminho); }, [caminho]);
  // O style.css deixa .reveal invisível até receber .in (scroll-reveal do js/app.js).
  useEffect(() => {
    const ver = new IntersectionObserver((lista) => lista.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); ver.unobserve(e.target); } }), { threshold: 0.05 });
    const procurar = () => document.querySelectorAll('.reveal:not(.in)').forEach((el) => ver.observe(el));
    procurar();
    const mudancas = new MutationObserver(procurar);
    mudancas.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return () => { mudancas.disconnect(); ver.disconnect(); };
  }, [caminho]);
  return null;
}
