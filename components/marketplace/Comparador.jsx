'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

const CHAVE = 'sokofy_cmp', MAX = 4;
const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || '[]').filter((x) => x && x.id).slice(0, MAX); } catch { return []; } };
const gravar = (l) => { try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch {} window.dispatchEvent(new Event('sokofy:cmp')); };
function useLista() {
  const [l, setL] = useState([]);
  useEffect(() => { const f = () => setL(ler()); f(); window.addEventListener('sokofy:cmp', f); window.addEventListener('storage', f); return () => { window.removeEventListener('sokofy:cmp', f); window.removeEventListener('storage', f); }; }, []);
  return l;
}

// Botão "Comparar" (página do produto): guarda até 4 produtos no aparelho.
export function BotaoComparar({ id, nome }) {
  const l = useLista();
  const dentro = l.some((x) => x.id === id);
  const cheio = !dentro && l.length >= MAX;
  return <button type="button" className="btn btn-outline" disabled={cheio} title={cheio ? `Máximo de ${MAX} produtos` : undefined} onClick={() => gravar(dentro ? l.filter((x) => x.id !== id) : [...l, { id, nome }])}>{dentro ? '✓ Na comparação' : 'Comparar'}</button>;
}

// Barra fixa com os produtos escolhidos; leva a /comparar?ids=.
export default function ComparadorBarra() {
  const l = useLista();
  if (!l.length) return null;
  return (
    <div className="nx-cmpbar" role="region" aria-label="Comparação de produtos">
      <span>{l.length} {l.length === 1 ? 'produto' : 'produtos'} para comparar</span>
      <span style={{ display: 'flex', gap: 8 }}>
        {l.length >= 2 && <Link className="btn btn-primary" href={`/comparar?ids=${l.map((x) => encodeURIComponent(x.id)).join(',')}`}>Comparar</Link>}
        <button type="button" className="btn btn-outline" onClick={() => gravar([])}>Limpar</button>
      </span>
    </div>
  );
}
