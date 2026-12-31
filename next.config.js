/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Ficheiros do vanilla servidos de public/ (híbrido): versionados com ?v=, cache longo como no _headers original.
  async redirects() {
    return [{ source: '/loja/autor-:id', destination: '/pessoa/:id', permanent: false }];
  },
  async headers() {
    const seguranca = [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' }, { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(self)' }];
    return [{ source: '/:path*', headers: seguranca }];
  },
  // Mantém os links antigos do vanilla vivos (SEO): /product.html?id=123 → /produto/123
  async redirects() {
    const comId = (source, destination) => ({ source, has: [{ type: 'query', key: 'id', value: '(?<id>.+)' }], destination, permanent: true });
    return [
      { source: '/ecossistema', destination: '/business', permanent: false },
      // Links de notificações do backend (também abertos pelo push, que não passa por lib/notificacoes.js).
      ...[['/wallet', '/carteira'], ['/profile', '/perfil'], ['/finance', '/financas'], ['/products/:id', '/produto/:id'], ['/support/:id', '/suporte'], ['/admin/disputes', '/admin/disputas'], ['/admin/reports', '/admin/denuncias'], ['/admin/support', '/admin/suporte'], ['/admin/sellers', '/admin/utilizadores']].map(([source, destination]) => ({ source, destination, permanent: false })),
      comId('/product.html', '/produto/:id'),
      comId('/bazar.html', '/loja/:id'),
      ...[['/login.html', '/entrar'], ['/register.html', '/registar'], ['/forgot-password.html', '/recuperar'], ['/verify-email.html', '/verificar-email'], ['/profile.html', '/perfil'], ['/settings.html', '/definicoes'], ['/terms.html', '/termos'], ['/privacy.html', '/privacidade']].map(([source, destination]) => ({ source, destination, permanent: true })),
      ...[['/cart.html', '/carrinho'], ['/checkout.html', '/checkout'], ['/my-orders.html', '/encomendas'], ['/favorites.html', '/favoritos'], ['/my-products.html', '/meus-produtos']].map(([source, destination]) => ({ source, destination, permanent: true })),
      comId('/order-detail.html', '/encomendas/:id'),
      ...[['/notifications.html', '/notificacoes'], ['/comunidades.html', '/comunidades'], ['/anuncios.html', '/anuncios'], ['/support.html', '/suporte'], ['/refund-policy.html', '/reembolsos']].map(([source, destination]) => ({ source, destination, permanent: true })),
      { source: '/anuncio.html', has: [{ type: 'query', key: 'edit', value: '(?<edit>.+)' }], destination: '/anuncios/:edit/editar', permanent: true },
      { source: '/anuncio.html', has: [{ type: 'query', key: 'draft', value: '(?<draft>.+)' }], destination: '/anuncios/novo?draft=:draft', permanent: true },
      { source: '/anuncio.html', destination: '/anuncios/novo', permanent: true },
      { source: '/historia.html', has: [{ type: 'query', key: 'edit', value: '(?<edit>.+)' }], destination: '/historias/:edit/editar', permanent: true },
      { source: '/historia.html', has: [{ type: 'query', key: 'draft', value: '(?<draft>.+)' }], destination: '/historias/nova?draft=:draft', permanent: true },
      { source: '/historia.html', destination: '/historias/nova', permanent: true },
      { source: '/historia-video.html', destination: '/historias/nova', permanent: true },
      { source: '/newreels.html', has: [{ type: 'query', key: 'edit', value: '(?<edit>.+)' }], destination: '/reels/:edit/editar', permanent: true },
      { source: '/newreels.html', has: [{ type: 'query', key: 'draft', value: '(?<draft>.+)' }], destination: '/reels/novo?draft=:draft', permanent: true },
      { source: '/newreels.html', destination: '/reels/novo', permanent: true },
      { source: '/hashtag.html', has: [{ type: 'query', key: 'tag', value: '(?<tag>.+)' }], destination: '/hashtag/:tag', permanent: true },
      ...[['/chat.html', '/conversas'], ['/reels.html', '/reels'], ['/explorar.html', '/explorar'], ['/meufeed.html', '/meu-feed'], ['/admin.html', '/admin'], ['/admin-users.html', '/admin/utilizadores'], ['/admin-products.html', '/admin/produtos'], ['/admin-orders.html', '/admin/encomendas'], ['/admin-denuncias.html', '/admin/denuncias'], ['/admin-broadcast.html', '/admin/difusao'], ['/admin-logs.html', '/admin/logs'], ['/wallet.html', '/carteira'], ['/finance.html', '/financas'], ['/premium.html', '/premium'], ['/admin-wallet.html', '/admin/carteiras'], ['/admin-finance.html', '/admin/financas'], ['/admin-premium.html', '/admin/premium'], ['/admin-monitoring.html', '/admin/monitorizacao'], ['/admin-api.html', '/admin/api'], ['/admin-reports.html', '/admin/relatorios']].map(([source, destination]) => ({ source, destination, permanent: true })),
      comId('/comunidade.html', '/comunidades/:id'),
      ...[['/novoproduto.html', '/novo-produto'], ['/nova-comunidade.html', '/comunidades/nova'], ['/amigos.html', '/amigos']].map(([source, destination]) => ({ source, destination, permanent: true })),
      ...[['/home.html', '/'], ['/index.html', '/'], ['/ranking.html', '/ranking'], ['/referrals.html', '/convites'], ['/wallet-history.html', '/carteira/historico'], ['/comparar.html', '/comparar'], ['/dashboard.html', '/dashboard'], ['/menu.html', '/menu'], ['/mais.html', '/mais']].map(([source, destination]) => ({ source, destination, permanent: true })),
      { source: '/pessoa.html', has: [{ type: 'query', key: 'id', value: '(?<id>.+)' }], destination: '/pessoa/:id', permanent: true },
      ...[['/my-bazar.html', '/meu-bazar'], ['/seller-guidelines.html', '/regras-vendedor'], ['/lista.html', '/lista'], ['/rascunhos.html', '/rascunhos'], ['/kit-vendedor.html', '/kit-vendedor']].map(([source, destination]) => ({ source, destination, permanent: true })),
      { source: '/bazars.html', destination: '/lojas', permanent: true },
      { source: '/category.html', destination: '/categorias', permanent: true },
      { source: '/products.html', has: [{ type: 'query', key: 'q', value: '(?<q>.+)' }], destination: '/produtos?q=:q', permanent: true },
      { source: '/products.html', destination: '/produtos', permanent: true },
      { source: '/search.html', has: [{ type: 'query', key: 'q', value: '(?<q>.+)' }], destination: '/pesquisa?q=:q', permanent: true },
      { source: '/search.html', destination: '/pesquisa', permanent: true },
    ];
  },
};
