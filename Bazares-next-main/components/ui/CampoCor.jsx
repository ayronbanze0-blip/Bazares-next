'use client';
import { useEffect, useRef, useState } from 'react';
import Icone from '@/components/Icone';

// Amostras de cor + "personalizar" (Bazares.enhanceColor). A 1.ª é a cor de destaque escolhida pela pessoa.
const BASE = ['#0EA5E9', '#F59E0B', '#EF4444', '#8B5CF6', '#111827'];

export default function CampoCor({ id, value, onChange }) {
  const [destaque, setDestaque] = useState('#00B4FF');
  const nativo = useRef(null);
  useEffect(() => { const c = getComputedStyle(document.documentElement).getPropertyValue('--b-500').trim(); if (/^#[0-9a-f]{6}$/i.test(c)) setDestaque(c); }, []);
  const paleta = [destaque, ...BASE.filter((c) => c.toLowerCase() !== destaque.toLowerCase())];
  const actual = String(value || '').toLowerCase(), outra = !paleta.some((c) => c.toLowerCase() === actual);
  return (
    <div className="color-swatches" id={id} role="group" aria-label="Cor">
      {paleta.map((c) => <button key={c} type="button" className={`color-swatch${c.toLowerCase() === actual ? ' on' : ''}`} style={{ background: c }} aria-label={`Cor ${c}`} aria-pressed={c.toLowerCase() === actual} onClick={() => onChange(c)} />)}
      <button type="button" className={`color-swatch color-swatch--custom${outra ? ' on' : ''}`} style={outra && value ? { background: value } : undefined} aria-label="Personalizar cor" onClick={() => nativo.current?.click()}><Icone n={outra ? 'check' : 'plus'} s={16} w={2.4} /></button>
      <input ref={nativo} type="color" tabIndex={-1} aria-hidden="true" value={/^#[0-9a-f]{6}$/i.test(value) ? value : destaque} onChange={(e) => onChange(e.target.value)} style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }} />
    </div>
  );
}
