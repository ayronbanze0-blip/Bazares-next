'use client';
import { useState } from 'react';
// Rascunho de formulário em folha: sobrevive a fechar e reabrir, só neste separador.
export function useRascunho(chave, inicial) {
  const k = `sokofy:rascunho:${chave}`;
  const [v, setV] = useState(() => { try { return { ...inicial, ...JSON.parse(sessionStorage.getItem(k) || '{}') }; } catch { return inicial; } });
  const mudar = (parte) => setV((a) => { const n = { ...a, ...parte }; try { sessionStorage.setItem(k, JSON.stringify(n)); } catch {} return n; });
  const limpar = () => { try { sessionStorage.removeItem(k); } catch {} };
  return [v, mudar, limpar];
}
