// Repetir um envio só é seguro quando o servidor o reconhece pela chave. Sem chave, uma resposta perdida
// (rede lenta) faria a mesma mensagem, comentário ou cobrança duas vezes.
export function politica(method, body, { tries, timeout } = {}) {
  const segura = method === 'GET' || method === 'HEAD' || !!body?.idempotencyKey;
  // Uma só tentativa espera mais: o servidor pode estar a acordar.
  return { tries: tries ?? (segura ? 3 : 1), timeout: timeout ?? (segura ? 20000 : 60000) };
}

// A mesma compra mantém a mesma chave, mesmo que a página seja recarregada depois de a rede falhar.
const GUARDADA = 'sokofy_pedido';
const PRAZO = 30 * 60000;
const novaChave = () => globalThis.crypto?.randomUUID?.() || `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const ler = (loja) => { try { return JSON.parse(loja.getItem(GUARDADA)); } catch { return null; } };
const armazem = () => { try { return globalThis.sessionStorage; } catch { return null; } };
let memoria = null;

export function chaveDaCompra(userId, itens, loja = armazem(), agora = Date.now()) {
  const compra = JSON.stringify([userId || '', itens.map((i) => `${i.productId}:${i.qty}`).sort()]);
  const antes = ler(loja) || memoria;
  if (antes && antes.compra === compra && agora - antes.criada < PRAZO) return antes.chave;
  memoria = { compra, chave: novaChave(), criada: agora };
  try { loja.setItem(GUARDADA, JSON.stringify(memoria)); } catch {}
  return memoria.chave;
}
export function esquecerCompra(loja = armazem()) {
  memoria = null;
  try { loja.removeItem(GUARDADA); } catch {}
}
