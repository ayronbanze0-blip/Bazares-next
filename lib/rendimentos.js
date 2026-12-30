// Soko Learn (proposta 08.E): vendas brutas, comissão e líquido a partir das compras reais.
export function rendimentos(cursos) {
  const v = (cursos || []).flatMap((i) => (i.purchases || []).map((p) => ({ titulo: i.title, bruto: Number(p.price) || 0, comissao: Number(p.fee) || 0, data: String(p.createdAt || '').slice(0, 10) })));
  const soma = (k) => Math.round(v.reduce((s, x) => s + x[k], 0) * 100) / 100;
  return { vendas: v, bruto: soma('bruto'), comissao: soma('comissao'), liquido: Math.round((soma('bruto') - soma('comissao')) * 100) / 100 };
}
