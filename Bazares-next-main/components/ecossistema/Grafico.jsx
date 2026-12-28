'use client';
// Gráfico de linha em SVG, sem bibliotecas. Tocar num ponto mostra o valor.
import { useState } from 'react';

export default function Grafico({ dados, formato = (v) => v.toLocaleString('pt-MZ') }) {
  const [sel, setSel] = useState(null);
  const i = sel !== null && sel < dados.length ? sel : dados.length - 1;
  const max = Math.max(...dados.map((p) => p.v), 1);
  const x = (n) => (dados.length === 1 ? 160 : 10 + (n * 300) / (dados.length - 1));
  const y = (v) => 110 - (v / max) * 95;
  const linha = dados.map((p, n) => `${x(n)},${y(p.v)}`).join(' ');
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox="0 0 320 120" width="100%" role="group" aria-label={`Gráfico com ${dados.length} valores, máximo ${formato(max)}`} style={{ color: 'var(--b-500)' }}>
        {[15, 62.5, 110].map((h) => <line key={h} x1="10" x2="310" y1={h} y2={h} stroke="var(--brd)" />)}
        {dados.length > 1 && <polygon points={`10,110 ${linha} 310,110`} fill="currentColor" opacity=".12" />}
        <polyline points={linha} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        {dados.map((p, n) => (
          <g key={p.id} role="button" tabIndex={0} aria-label={`${p.nome}: ${formato(p.v)}`} onClick={() => setSel(n)} onFocus={() => setSel(n)} style={{ cursor: 'pointer' }}>
            <circle cx={x(n)} cy={y(p.v)} r="14" fill="transparent" />
            <circle cx={x(n)} cy={y(p.v)} r={n === i ? 6 : dados.length > 40 ? 0 : 3.5} fill="currentColor" />
          </g>
        ))}
      </svg>
      <figcaption className="sv-meta" aria-live="polite">{dados[i].nome}: <b>{formato(dados[i].v)}</b></figcaption>
    </figure>
  );
}
