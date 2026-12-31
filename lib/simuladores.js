// Contas dos simuladores (proposta 03.G, 06.G, 06.H). Só dados reais; nada inventado.
const c = (n) => Math.round(n * 100) / 100;
export function receita(bilhetes, preco, taxaPct) {
  const bruta = c(Math.max(0, Number(bilhetes) || 0) * Math.max(0, Number(preco) || 0));
  const comissao = c(bruta * (Number(taxaPct) || 0) / 100);
  return { bruta, comissao, liquida: c(bruta - comissao) };
}
// Média das campanhas já terminadas da própria conta. null = histórico insuficiente.
export function estimativa(campanhas, total, agora = Date.now()) {
  const fim = (campanhas || []).filter((x) => !['PENDENTE', 'REJEITADA', 'CANCELADA'].includes(x.status) && new Date(x.endsAt).getTime() < agora && Number(x.paid) > 0);
  const soma = (k) => fim.reduce((s, x) => s + Number(x[k] || 0), 0);
  const pago = soma('paid'), vistas = soma('views');
  if (vistas < 100) return null;
  return { vistas: Math.round(vistas / pago * total), cliques: Math.round(soma('clicks') / pago * total), base: fim.length };
}
