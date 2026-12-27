'use client';
import { efeitoCarrinho, saltarContador } from '@/lib/efeitos';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { enfileirar } from '@/lib/fila-acoes';
import { avisar } from '@/lib/avisos';
import { useSession } from '@/lib/session';
import { useCarrinho } from '@/lib/carrinho';

// Acções de compra da página de produto (a página continua renderizada no servidor; só isto é cliente).
export default function AddToCart({ productId, stock }) {
  const { logado, pronto } = useSession();
  const { adicionar } = useCarrinho();
  const router = useRouter();
  const path = usePathname();
  const max = Math.max(0, Number(stock) || 0);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState('');
  const [fav, setFav] = useState(false);
  const [busy, setBusy] = useState(false);
  const entrar = () => router.push('/entrar?next=' + encodeURIComponent(path || '/'));

  async function carrinho(e) {
    if (!logado) return entrar();
    setBusy(true); setMsg('');
    efeitoCarrinho(e?.currentTarget);
    try { await adicionar(productId, qty); saltarContador(); setMsg('Adicionado ao carrinho.'); } catch (err) { setMsg(err?.message || 'Não foi possível adicionar.'); }
    setBusy(false);
  }
  async function favorito() {
    if (!logado) return entrar();
    try { await request('POST', `/products/${encodeURIComponent(productId)}/favorite`); setFav((f) => !f); }
    catch (e) {
      if (e?.networkError) { const r = enfileirar(`favorite:${productId}`, 'favorite', { productId }, 'favorito', { alternancia: true }); setFav((f) => !f); avisar(r === 'cancelada' ? 'Alteração anulada.' : 'Sem ligação — o favorito vai ser guardado quando a internet voltar.', 'warn', 4000); }
      else setMsg(e?.message || 'Não foi possível guardar.');
    }
  }
  if (max <= 0) return <p className="p-stock p-stock--out" style={{ margin: '12px 0' }}>Esgotado</p>;
  return (
    <div style={{ margin: '14px 0', display: 'grid', gap: 10 }}>
      <div className="qty-step" role="group" aria-label="Quantidade" style={{ justifySelf: 'start' }}>
        <button type="button" aria-label="Diminuir quantidade" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
        <span aria-live="polite">{qty}</span>
        <button type="button" aria-label="Aumentar quantidade" onClick={() => setQty((q) => Math.min(max, q + 1))}>+</button>
      </div>
      <button className="btn btn-primary" type="button" disabled={busy || !pronto} onClick={() => (logado ? router.push(`/checkout?produto=${encodeURIComponent(productId)}&qtd=${qty}`) : entrar())}>Comprar agora</button>
      <button className="btn btn-outline" type="button" disabled={busy || !pronto} onClick={carrinho}>Adicionar ao carrinho</button>
      <button className="btn btn-outline" type="button" onClick={favorito} aria-pressed={fav}>{fav ? 'Guardado nos favoritos' : 'Guardar nos favoritos'}</button>
      {msg && <p className="u-caption" role="status">{msg}</p>}
    </div>
  );
}
