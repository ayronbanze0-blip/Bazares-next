// Máscaras de campo (porta de Bazares.InputMask, core.js). Funções puras: recebem o texto e devolvem o texto formatado.
// <input value={tel} onChange={(e) => setTel(mascaraTelefone(e.target.value))} />
// Telefone moçambicano: +258 8X XXX XXXX (aceita colar com ou sem +258).
export function mascaraTelefone(v) {
  let d = String(v ?? '').replace(/\D/g, '');
  if (d.startsWith('258')) d = d.slice(3);
  d = d.slice(0, 9);
  if (!d) return '';
  let out = `+258 ${d.slice(0, 2)}`;
  if (d.length > 2) out += ` ${d.slice(2, 5)}`;
  if (d.length > 5) out += ` ${d.slice(5, 9)}`;
  return out;
}
// Valor monetário com separador de milhares enquanto se escreve ("1500000" → "1 500 000" em pt-PT).
export const mascaraMoeda = (v) => { const d = String(v ?? '').replace(/\D/g, ''); return d ? Number(d).toLocaleString('pt-PT') : ''; };
// Número "limpo" para enviar ao servidor.
export const soDigitos = (v) => String(v ?? '').replace(/\D/g, '');
