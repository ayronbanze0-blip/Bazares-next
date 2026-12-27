'use client';
import { useState } from 'react';

// Controlo de duas pontas para o preço (initRangeSlider). Os campos escondidos min/max seguem no formulário GET.
const CHAO = 0, TECTO = 50000, PASSO = 100;
const pct = (v) => ((v - CHAO) / (TECTO - CHAO)) * 100;

export default function FaixaPreco({ min = '', max = '' }) {
  const [lo, setLo] = useState(Number(min) || CHAO), [hi, setHi] = useState(Number(max) || TECTO);
  const [mexido, setMexido] = useState(false);
  const a = Math.min(lo, hi), b = Math.max(lo, hi);
  const mudar = (set) => (e) => { setMexido(true); set(Number(e.target.value)); };
  return (
    <div style={{ flex: 1, minWidth: 220 }}>
      <div className="range-slider">
        <div className="rs-track" /><div className="rs-fill" style={{ left: `${Math.min(100, pct(a))}%`, right: `${Math.max(0, 100 - pct(b))}%` }} />
        <input type="range" min={CHAO} max={TECTO} step={PASSO} value={lo} onChange={mudar(setLo)} aria-label="Preço mínimo" />
        <input type="range" min={CHAO} max={TECTO} step={PASSO} value={hi} onChange={mudar(setHi)} aria-label="Preço máximo" />
      </div>
      <div className="rs-values"><span>{a} MT</span><span>{b >= TECTO ? `${b}+ MT` : `${b} MT`}</span></div>
      {/* sem mexer, um valor escrito no endereço (ex.: acima do tecto) mantém-se tal como veio */}
      <input type="hidden" name="min" value={mexido ? (a > CHAO ? a : '') : min} />
      <input type="hidden" name="max" value={mexido ? (b < TECTO ? b : '') : max} />
    </div>
  );
}
