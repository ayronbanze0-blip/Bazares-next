'use client';
import { useEffect } from 'react';
import { pesquisaFeita, produtoVisto } from '@/lib/analytics';
import Mente from '@/lib/mente';
import { request } from '@/lib/api';

// Pequenos "gatilhos" para páginas renderizadas no servidor: disparam o evento uma vez, no browser, e não mostram nada.
export function TrackProduto({ produto }) {
  useEffect(() => {
    produtoVisto(produto);
    // Contador de visualizações do servidor: uma vez por produto e por sessão, sem bloquear nada.
    try { const k = `bz_viewed_${produto?.id}`; if (produto?.id && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); request('POST', `/products/${encodeURIComponent(produto.id)}/viewed`, { body: {} }).catch(() => {}); } } catch { /* sem sessionStorage */ }
    // A Mente aprende no telemóvel (localStorage) o que a pessoa vê, para ordenar as recomendações. Não vai para o servidor.
    try { const c = produto?.category; Mente.interesses.ver({ categoria: (c && c.name) || c, hashtags: Mente.util.hashtags(produto?.description || ''), vendedor: produto?.sellerId }); } catch {}
  }, [produto?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
export function TrackPesquisa({ query, produtos, lojas }) {
  useEffect(() => { if (query) { pesquisaFeita({ query, tab: 'tudo', resultsCount: (produtos || 0) + (lojas || 0) }); try { Mente.interesses.ver({ termo: query }); } catch {} } }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
