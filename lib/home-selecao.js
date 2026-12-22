// Porta de productCompleteness / pickTrending / diversifyByStore (home.html do www).
export function completude(p) {
  const t = (v) => String(v == null ? '' : v).trim();
  const fotos = (p.images || []).filter((i) => i && i.url).length || (t(p.image || p.coverUrl) ? 1 : 0);
  const nome = t(p.name).length, desc = t(p.description).length;
  const pts = (fotos >= 3 ? 25 : fotos >= 1 ? 12 : 0) + (nome >= 15 ? 10 : nome > 0 ? 5 : 0) + (desc >= 150 ? 20 : desc >= 20 ? 10 : 0)
    + (t(p.category) ? 5 : 0) + (t(p.brand) ? 5 : 0) + ((t(p.color) || t(p.size)) ? 5 : 0) + (t(p.deliveryTime) ? 10 : 0) + (t(p.paymentMethods) ? 10 : 0) + ((t(p.warranty) || t(p.returnPolicy)) ? 10 : 0);
  return pts / 100;
}
// Os 3 primeiros vêm de lojas diferentes sempre que possível; o resto mantém a ordem do backend.
export function diversificar(produtos, frente = 3) {
  const vistas = new Set(), f = [], resto = [];
  for (const p of produtos) {
    const k = p.bazar?.id || p.bazar?.name || `_${resto.length}`;
    if (f.length < frente && !vistas.has(k)) { vistas.add(k); f.push(p); } else resto.push(p);
  }
  return [...f, ...resto];
}
export function escolherTendencias(produtos, n = 4) {
  const pont = produtos.map((p, i) => ({ p, i, c: completude(p) })).sort((a, b) => (b.c - a.c) || (a.i - b.i));
  return diversificar(pont.map((x) => x.p), n).slice(0, n);
}
export const PROMO = [
  { texto: 'Venda mais', sub: 'Uma loja online completa para impulsionar as suas vendas.', img: '/images/vantagens/01_vende_mais.png', cta: 'Começar a vender', href: '/meu-bazar' },
  { texto: 'Compre com confiança', sub: 'Compras seguras com proteção ao comprador e garantia.', img: '/images/vantagens/02_compra_confianca.png', cta: 'Comprar agora', href: '/produtos' },
  { texto: 'Siga as lojas', sub: 'Siga as suas lojas favoritas e receba novidades em primeiro.', img: '/images/vantagens/03_segue_lojas.png', cta: 'Ver lojas', href: '/lojas' },
  { texto: 'Descubra novidades', sub: 'Novos produtos, tendências e promoções todos os dias.', img: '/images/vantagens/04_descobre_novidades.png', cta: 'Descobrir', href: '/explorar' },
  { texto: 'Marketplace + Rede social', sub: 'Compre, vende e interage com uma comunidade ativa.', img: '/images/vantagens/05_marketplace_social.png', cta: 'Explorar', href: '/explorar' },
];
