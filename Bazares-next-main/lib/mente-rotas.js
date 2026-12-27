// A Mente devolve destinos no formato do vanilla ({ pagina: 'order-detail.html', params: { id } }); aqui passam a rotas do Next.
const FIXAS = { 'home.html': '/', 'cart.html': '/carrinho', 'chat.html': '/conversas', 'login.html': '/entrar', 'my-bazar.html': '/meu-bazar', 'my-orders.html': '/encomendas', 'my-products.html': '/meus-produtos',
  'novoproduto.html': '/novo-produto', 'settings.html': '/definicoes', 'support.html': '/suporte', 'verify-email.html': '/verificar-email', 'wallet.html': '/carteira' };
const COM_ID = { 'order-detail.html': ['/encomendas', '/encomendas'], 'bazar.html': ['/loja', '/lojas'], 'pessoa.html': ['/pessoa', '/perfil'], 'product.html': ['/produto', '/produtos'] };
export function rotaDe(accao) {
  if (!accao?.pagina) return null;
  if (FIXAS[accao.pagina]) return FIXAS[accao.pagina];
  const c = COM_ID[accao.pagina]; if (!c) return null;
  const id = accao.params?.id || accao.params?.slug;
  return id ? `${c[0]}/${encodeURIComponent(id)}` : c[1];
}
