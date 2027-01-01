// Nome que a página aberta mostra no cabeçalho (perfil, loja, produto).
let nome = '';
const ouvintes = new Set();
export const lerTitulo = () => nome;
export const porTitulo = (v) => { nome = v || ''; ouvintes.forEach((f) => f()); };
export const ouvirTitulo = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
