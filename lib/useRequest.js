'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from './api';

// Leitura de dados com estado único { dados, erro, carregando } — substitui o padrão useEffect+request+setX repetido nos componentes.
// Opções: params, ttl (cache curto, ms), poll (ms; só com o separador visível), enabled, select (extrai a lista da resposta).
export function useRequest(caminho, { params, ttl, poll = 0, enabled = true, select } = {}) {
  const [st, setSt] = useState({ dados: null, erro: '', carregando: !!enabled });
  const sel = useRef(select); sel.current = select;
  const chave = JSON.stringify([caminho, params || null]);
  const ler = useCallback(async () => {
    try { const r = await request('GET', caminho, { params, ttl }); const d = r?.data; setSt({ dados: sel.current ? sel.current(d) : d, erro: '', carregando: false }); }
    catch (e) { setSt((o) => ({ dados: o.dados, erro: e?.message || 'Não foi possível carregar.', carregando: false })); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, ttl]);
  useEffect(() => {
    if (!enabled || !caminho) return;
    let vivo = true;
    const volta = () => { if (vivo) ler(); };
    volta();
    const t = poll ? setInterval(() => { if (!document.hidden) volta(); }, poll) : null;
    window.addEventListener('sokofy:online', volta); // ao recuperar a ligação, volta a ler
    return () => { vivo = false; t && clearInterval(t); window.removeEventListener('sokofy:online', volta); };
  }, [ler, poll, enabled, caminho]);
  return { ...st, recarregar: ler };
}
