// Regras das propostas de preço (bzOfferCheck) e aviso "Baixou de preço" (bzPriceWatch). Só neste aparelho, por conta.
import { mt } from './format';

const ler = (k, u) => { try { return JSON.parse(localStorage.getItem(`${k}:${u || 'anon'}`)) || {}; } catch { return {}; } };
const gravar = (k, u, v) => { try { localStorage.setItem(`${k}:${u || 'anon'}`, JSON.stringify(v)); } catch {} };
function podar(o, max) { const ks = Object.keys(o); if (ks.length > max) { ks.sort((a, b) => o[a].t - o[b].t); delete o[ks[0]]; } return o; }

// '' se pode enviar; senão o texto do aviso.
export function verificarProposta({ uid, produtoId, preco, valor }) {
  if (!(valor > 0)) return 'Escreva o valor que quer propor.';
  if (valor >= preco) return 'A proposta tem de ser inferior ao preço atual. Se aceitas o preço, usa Comprar.';
  const u = ler('bz_offers', uid)[produtoId];
  if (u && Date.now() - u.t < 3600000) return `Já propuseste ${mt(u.v)} há ${Math.max(1, Math.round((Date.now() - u.t) / 60000))} min. Aguarda a resposta do vendedor antes de enviar outra.`;
  return '';
}
export function guardarProposta(uid, produtoId, valor) {
  const o = ler('bz_offers', uid); o[produtoId] = { v: valor, t: Date.now() };
  gravar('bz_offers', uid, podar(o, 80));
}
export function vigiarPreco(uid, id, preco) {
  if (!id || !(preco > 0)) return null;
  const todos = ler('bz_price_watch', uid), r = todos[id], agora = Date.now();
  let queda = null;
  if (!r) todos[id] = { last: preco, t: agora };
  else if (preco < r.last) { todos[id] = { last: preco, from: r.last, t: agora }; queda = { de: r.last, para: preco }; }
  else if (preco === r.last && r.from && agora - r.t < 7 * 86400000) queda = { de: r.from, para: preco };
  else if (preco > r.last) todos[id] = { last: preco, t: agora };
  gravar('bz_price_watch', uid, podar(todos, 200));
  return queda;
}
