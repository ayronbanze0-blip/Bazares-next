// O que cada coisa põe no cartaz. Só dados reais do registo; o que falta não aparece.
import { mt } from '@/lib/format';
import { origemPublica } from '@/lib/partilhar';

const data = (d) => (d ? new Date(d).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'long' }) : '');
const link = (caminho) => `${origemPublica()}${caminho}`;

export const cartazProduto = (p, servico = false) => ({
  etiqueta: servico ? 'SERVIÇO' : 'À VENDA', titulo: p.name, destaque: Number(p.price) > 0 ? mt(p.price) : '',
  linhas: [p.location], qr: link(`/produto/${p.id}`), legenda: servico ? 'Leia para pedir este serviço' : 'Leia para ver e comprar', imagem: p.images?.[0]?.url || p.image || '',
});
export const cartazCupao = (c) => ({
  etiqueta: 'CUPÃO DE DESCONTO', titulo: c.description || 'Desconto na nossa loja', destaque: c.type === 'PERCENT' ? `-${Number(c.value)}%` : `-${mt(c.value)}`,
  linhas: [`Código: ${c.code}`, c.minOrderAmount ? `Em compras a partir de ${mt(c.minOrderAmount)}` : '', c.firstOrderOnly ? 'Só na primeira compra' : '', c.expiresAt ? `Válido até ${data(c.expiresAt)}` : ''],
  legenda: 'Leia para visitar a loja',
});
export const cartazVaga = (j) => ({
  etiqueta: 'ESTAMOS A CONTRATAR', titulo: j.title, destaque: '',
  linhas: [j.company, j.zone, j.salary ? `Salário: ${j.salary}` : '', j.expiresAt ? `Candidaturas até ${data(j.expiresAt)}` : ''],
  qr: link(`/vagas?abrir=${j.id}`), legenda: 'Leia para se candidatar',
});
export const cartazLoja = (b) => ({
  etiqueta: 'A NOSSA LOJA', titulo: b.name, destaque: '', linhas: [b.description, b.location],
  qr: b.slug ? link(`/loja/${b.slug}`) : '', legenda: 'Leia para ver os produtos', imagem: b.coverUrl || b.logoUrl || '',
});
