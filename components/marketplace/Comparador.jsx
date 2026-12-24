'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import '../../app/comparar/comparar.css';
import { avisar } from '@/lib/avisos';
import Icone from '@/components/Icone';

const CHAVE = 'sokofy_cmp', MAX = 3;
const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || '[]').filter((x) => x && x.id).slice(0, MAX); } catch { return []; } };
const gravar = (l) => { try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch {} window.dispatchEvent(new Event('sokofy:cmp')); };
function useLista() {
  const [l, setL] = useState([]);
  useEffect(() => { const f = () => setL(ler()); f(); window.addEventListener('sokofy:cmp', f); window.addEventListener('storage', f); return () => { window.removeEventListener('sokofy:cmp', f); window.removeEventListener('storage', f); }; }, []);
  return l;
}

// Botão "Comparar este produto" (compare.js do www): guarda até 3 produtos no aparelho.
export function BotaoComparar({ id, nome }) {
  const l = useLista();
  const dentro = l.some((x) => x.id === id);
  function alternar() {
    if (dentro) return gravar(l.filter((x) => x.id !== id));
    if (l.length >= MAX) return avisar(`Pode comparar até ${MAX} produtos. Remova um primeiro.`, 'warn');
    gravar([...l, { id, nome }]);
  }
  return <button type="button" className="btn btn-ghost btn-sm btn-block" id="pd-cmp-btn" style={{ marginBottom: 8 }} onClick={alternar}><Icone n="sliders" s={16} w={2} /> {dentro ? 'Remover da comparação' : 'Comparar este produto'}</button>;
}

// Barra fixa "Comparação — N de 3 produtos"; o botão leva a /comparar (que lê a lista guardada).
export default function ComparadorBarra() {
  const l = useLista(), caminho = usePathname();
  if (!l.length || !/^\/produto\//.test(caminho || '')) return null; // como no original: só na página do produto
  return (
    <div id="pd-cmp-bar" role="region" aria-label="Comparação de produtos">
      <b>Comparação<small>{l.length} de {MAX} produtos{l.length < 2 ? ' · adicione mais um' : ''}</small></b>
      {l.length >= 2 ? <Link className="btn btn-primary btn-sm" href="/comparar">Comparar</Link> : null}
    </div>
  );
}
