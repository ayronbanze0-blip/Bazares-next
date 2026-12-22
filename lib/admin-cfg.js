// Configuração das listas de administração (endpoints e acções do vanilla). Acções sobre dinheiro (carteira, finanças, premium) não estão aqui.
const id = (x) => encodeURIComponent(x.id);
export const ADMIN = {
  utilizadores: { endpoint: '/admin/users', chave: 'users', titulo: (x) => `${x.name} · ${x.role}`, sub: (x) => `${x.email}${x.isActive === false ? ' · Desactivado' : ''}${x.verifiedSeller ? ' · Verificado' : ''}`,
    acoes: [{ l: (x) => (x.isActive === false ? 'Reactivar' : 'Desactivar'), metodo: 'PATCH', url: (x) => `/admin/users/${id(x)}/toggle`, confirmar: (x) => `${x.isActive === false ? 'Reactivar' : 'Desactivar'} ${x.name}?` }, { l: 'Verificar vendedor', metodo: 'PATCH', url: (x) => `/admin/users/${id(x)}/verify-seller`, mostrar: (x) => !x.verifiedSeller }, { l: 'Enviar mensagem', metodo: 'POST', url: (x) => `/admin/users/${id(x)}/message`, campo: { l: 'Mensagem para o utilizador', max: 1000 }, body: (x, v) => ({ message: v }) }] },
  produtos: { endpoint: '/admin/products', chave: 'products', titulo: (x) => x.name, sub: (x) => `${x.bazar?.name || ''}${x.active === false ? ' · Oculto' : ''}${x.featured ? ' · Destaque' : ''}`,
    acoes: [{ l: (x) => (x.active === false ? 'Mostrar' : 'Ocultar'), metodo: 'PATCH', url: (x) => `/admin/products/${id(x)}/toggle` }, { l: (x) => (x.featured ? 'Tirar destaque' : 'Destacar'), metodo: 'PATCH', url: (x) => `/admin/products/${id(x)}/featured` }] },
  encomendas: { endpoint: '/admin/orders', chave: 'orders', titulo: (x) => `Encomenda ${String(x.id).slice(0, 8)} · ${x.status}`, sub: (x) => `${x.buyerName || ''} · ${x.total} MT` },
  denuncias: { endpoint: '/admin/reports', chave: 'reports', titulo: (x) => x.reason || x.type || 'Denúncia', sub: (x) => `${x.status || ''} ${x.description || ''}`.trim(),
    acoes: [{ l: 'Resolver', metodo: 'PATCH', url: (x) => `/admin/reports/${id(x)}/resolve`, confirmar: 'Marcar esta denúncia como resolvida?', mostrar: (x) => !/resolv/i.test(x.status || '') }] },
  disputas: { endpoint: '/admin/disputes', chave: 'disputes', titulo: (x) => `Disputa ${String(x.id).slice(0, 8)} · ${x.status || ''}`, sub: (x) => x.reason || x.description || '' },
  suporte: { endpoint: '/admin/support/tickets', chave: 'tickets', titulo: (x) => x.subject || 'Pedido de suporte', sub: (x) => `${x.status || ''} · ${x.user?.name || x.email || ''}` },
  cupoes: { endpoint: '/admin/coupons', chave: 'coupons', titulo: (x) => x.code, sub: (x) => `${x.active === false ? 'Desactivado' : 'Activo'} · ${x.discountValue ?? x.value ?? ''}`,
    acoes: [{ l: 'Desactivar', metodo: 'POST', url: (x) => `/admin/coupons/${id(x)}/disable`, confirmar: (x) => `Desactivar o cupão ${x.code}?`, mostrar: (x) => x.active !== false }] },
  banners: { endpoint: '/admin/banners', chave: 'banners', titulo: (x) => x.title || x.id, sub: (x) => `${x.placement || ''}${x.active === false ? ' · Inactivo' : ''}`,
    acoes: [{ l: 'Apagar', metodo: 'DELETE', url: (x) => `/admin/banners/${id(x)}`, confirmar: 'Apagar este banner? Esta acção não pode ser desfeita.' }] },
  logs: { endpoint: '/admin/audit-logs', chave: 'logs', titulo: (x) => x.action || x.event || 'Registo', sub: (x) => `${x.actor?.name || x.userId || ''} ${x.target || ''}`.trim(), pesquisa: false },
};
