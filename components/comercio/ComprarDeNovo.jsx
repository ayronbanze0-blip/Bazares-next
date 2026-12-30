'use client';
// Volta a pôr no carrinho os artigos de uma encomenda. O preço e o stock são os actuais, validados pelo servidor.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCarrinho } from '@/lib/carrinho';
import { avisar } from '@/lib/avisos';

export default function ComprarDeNovo({ itens }) {
  const { adicionar } = useCarrinho(), router = useRouter(), [busy, setBusy] = useState(false);
  async function repetir() {
    setBusy(true);
    let ok = 0, falhas = 0;
    for (const it of itens.filter((x) => x.productId)) { try { await adicionar(it.productId, it.qty || 1); ok += 1; } catch { falhas += 1; } }
    setBusy(false);
    if (!ok) return avisar('Estes artigos já não estão disponíveis.', 'error');
    if (falhas) avisar(`${falhas} artigo(s) indisponível(is) ficaram de fora.`);
    router.push('/carrinho');
  }
  return <button type="button" className="btn btn-primary btn-sm" onClick={repetir} disabled={busy}>{busy ? 'A adicionar…' : 'Comprar novamente'}</button>;
}
