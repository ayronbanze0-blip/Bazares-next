// Validação única de formulários (antes repetida em cada formulário). Cada regra devolve a mensagem de erro ou ''.
export const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
// Telemóvel de Moçambique: 8x xxx xxxx, com ou sem +258.
export const telefoneMZ = (v) => /^(?:\+?258)?8[2-7]\d{7}$/.test(String(v || '').replace(/[\s-]/g, ''));

export const regras = {
  obrigatorio: (msg) => (v) => (String(v ?? '').trim() ? '' : msg),
  minimo: (n, msg) => (v) => (String(v ?? '').trim().length >= n ? '' : msg),
  email: (msg = 'Insira um email válido.') => (v) => (emailValido(v) ? '' : msg),
  telefone: (msg = 'Insira um número válido (ex.: 84 123 4567).') => (v) => (!String(v || '').trim() || telefoneMZ(v) ? '' : msg),
  igual: (outro, msg) => (v) => (v === outro ? '' : msg),
};

// primeiroErro([[valor, regra, regra…], …]) → primeira mensagem ou ''.
export function primeiroErro(campos) {
  for (const [valor, ...rs] of campos) for (const r of rs) { const m = r(valor); if (m) return m; }
  return '';
}
