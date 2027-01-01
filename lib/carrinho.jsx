'use client';
import { tocar } from '@/lib/sfx';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { request } from './api';
import { useSession } from './session';

const Ctx = createContext({ itens: [], total: 0, qtd: 0, pronto: false, erro: false, adicionar: async () => {}, definirQtd: async () => {}, remover: async () => {}, limpar: async () => {}, recarregar: async () => {} });
export const useCarrinho = () => useContext(Ctx);
export const precoUnit = (i) => i.unitPrice ?? i.price ?? i.product?.price ?? 0;

// Carrinho no servidor (GET/POST/PATCH/DELETE /cart…), como o vanilla; só existe com sessão.
export function CarrinhoProvider({ children }) {
  const { pronto: sessaoPronta, logado } = useSession();
  const [itens, setItens] = useState([]);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState(false); // falha a ler não é o mesmo que carrinho vazio

  const recarregar = useCallback(async () => {
    if (!logado) { setItens([]); setErro(false); setPronto(true); return []; }
    try { const l = (await request('GET', '/cart'))?.data?.items || []; setItens(l); setErro(false); setPronto(true); return l; }
    catch { setErro(true); setPronto(true); return []; }
  }, [logado]);
  useEffect(() => { if (sessaoPronta) recarregar(); }, [sessaoPronta, recarregar]);

  const adicionar = useCallback(async (productId, qty = 1) => { await request('POST', '/cart/items', { body: { productId, qty } }); tocar('cart'); await recarregar(); }, [recarregar]);
  const definirQtd = useCallback(async (id, qty) => {
    if (qty < 1) return;
    setItens((l) => l.map((i) => (i.id === id ? { ...i, qty } : i))); // optimista; o servidor confirma a seguir
    try { await request('PATCH', `/cart/items/${encodeURIComponent(id)}`, { body: { qty } }); } finally { await recarregar(); }
  }, [recarregar]);
  const remover = useCallback(async (id) => { try { await request('DELETE', `/cart/items/${encodeURIComponent(id)}`); } finally { await recarregar(); } }, [recarregar]);
  const limpar = useCallback(async () => { try { await request('DELETE', '/cart'); } finally { await recarregar(); } }, [recarregar]);

  const valor = useMemo(() => ({
    itens, pronto, erro, adicionar, definirQtd, remover, limpar, recarregar,
    qtd: itens.reduce((n, i) => n + (i.qty || 0), 0),
    total: itens.reduce((s, i) => s + precoUnit(i) * (i.qty || 0), 0),
  }), [itens, pronto, erro, adicionar, definirQtd, remover, limpar, recarregar]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
