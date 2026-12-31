// Memória das folhas em cadeia (só neste separador) e links directos ?folha=<id>.
// A cadeia só é reposta quando a pessoa regressa com "voltar"/"avançar"; entrar pelo menu começa limpo.
let voltouEm = 0;
if (typeof window !== 'undefined') window.addEventListener('popstate', () => { voltouEm = Date.now(); });
export const regressou = () => Date.now() - voltouEm < 3000;

const k = (chave) => `sokofy:cadeia:${chave}`;
const temFuncao = (p) => Object.values(p || {}).some((x) => typeof x === 'function');

export function guardarCadeia(chave, pilha) {
  try {
    if (!pilha.length || pilha.some((n) => temFuncao(n.p))) sessionStorage.removeItem(k(chave));
    else sessionStorage.setItem(k(chave), JSON.stringify(pilha));
  } catch { /* armazenamento cheio ou bloqueado */ }
}

export function lerCadeia(chave, ecras) {
  try {
    const v = JSON.parse(sessionStorage.getItem(k(chave)) || '[]');
    return Array.isArray(v) && v.every((n) => ecras[n?.id]) ? v : [];
  } catch { return []; }
}

export function folhaDoLink(search, permitidas) {
  const id = new URLSearchParams(search).get('folha');
  return permitidas.includes(id) ? id : null;
}
