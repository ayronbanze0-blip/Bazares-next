// Portado de notifDestination / bzNotifIsRead (js/app.js). Os links do backend ainda vêm com nomes de páginas do vanilla:
// aqui convertem-se para as rotas do Next. Páginas ainda não migradas devolvem null (a notificação fica sem link, nunca um 404).
export const lida = (n) => (typeof n?.read === 'boolean' ? n.read : typeof n?.isRead === 'boolean' ? n.isRead : !!n?.readAt);

const MAPA = [
  [/^product\.html\?id=(.+)$/, (m) => `/produto/${m[1]}`],
  [/^bazar\.html\?id=(.+)$/, (m) => `/loja/${m[1]}`],
  [/^order-detail\.html\?id=(.+)$/, (m) => `/encomendas/${m[1]}`],
  [/^my-orders\.html/, () => '/encomendas'],
  [/^cart\.html/, () => '/carrinho'],
  [/^wallet\.html/, () => '/carteira'],
  [/^favorites\.html/, () => '/favoritos'],
  [/^my-products\.html/, () => '/meus-produtos'],
  [/^profile\.html/, () => '/perfil'],
  [/^settings\.html/, () => '/definicoes'],
  [/^hashtag\.html\?tag=(.+)$/, (m) => `/hashtag/${m[1]}`],
  [/^comunidades\.html/, () => '/comunidades'],
  [/^notifications\.html/, () => '/notificacoes'],
];

export function destino(n) {
  let l = String(n?.link || '').replace(/^\.?\//, '');
  if (l && l !== '#') {
    if (l.startsWith('/') ) return l;
    for (const [re, fn] of MAPA) { const m = l.match(re); if (m) return fn(m); }
    return null; // página ainda não migrada
  }
  const t = `${n?.title || ''} ${n?.message || ''}`.toLowerCase();
  if (/encomenda|pedido|avalia[çc]/.test(t)) return '/encomendas';
  return null;
}

export function grupo(d) {
  const dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((dia(new Date()) - dia(new Date(d))) / 86400000);
  return diff <= 0 ? 'Hoje' : diff === 1 ? 'Ontem' : diff < 7 ? 'Esta semana' : 'Anteriores';
}
