// Funções extra (porta de public/js/features.js do vanilla, usado por mais.html): cada secção liga-se a um endpoint do backend.
// Motor declarativo em components/mais/Mais.jsx: { id, role, title, load, name, sub, badge, actions, create, toolbar, kv, fields }.
// Fora daqui, de propósito: dinheiro e comandos (depósitos/levantamentos/ajuste de carteira → /admin/carteiras e /carteira; comando à app) e
// as secções que já têm página própria no Next (moradas no checkout, sessões, disputas, cupões/disputas/banners/suporte do admin).
import { cartazCupao } from '@/lib/cartazes';
import { E } from '@/lib/endpoints';
import { descarregar } from '@/lib/api';
import { mt as mt0 } from '@/lib/format';
import { perguntar } from '@/lib/camadas';

const mt = (n) => Number(n || 0).toLocaleString('pt-MZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00A0MT';
export const arr = (d) => { if (Array.isArray(d)) return d; for (const k in (d || {})) if (Array.isArray(d[k])) return d[k]; return []; };
const first = (...v) => v.find((x) => x !== undefined && x !== null && x !== '');
export const dt = (v) => (v ? new Date(v).toLocaleString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const dia = (v) => (v ? new Date(v).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const sub = (...p) => p.filter(Boolean).join(' · ');
void mt0;

// Campos reutilizáveis. t: text | number | textarea | select | check | date | produto (escolhe de os meus produtos). req, h (ajuda), m, max.
export const A = {
  address: [
    { k: 'label', l: 'Nome da morada (ex.: Casa)', req: 1 }, { k: 'recipientName', l: 'Quem recebe', req: 1 }, { k: 'phone', l: 'Telefone', req: 1 },
    { k: 'line', l: 'Rua / bairro / referência', req: 1, h: 'Inclua um ponto de referência para o estafeta.' }, { k: 'city', l: 'Cidade' }, { k: 'notes', l: 'Notas para o estafeta' },
    { k: 'isDefault', l: 'Usar como predefinida', t: 'check' },
  ],
  coupon: [
    { k: 'code', l: 'Código do cupão', req: 1, h: 'Entre 3 e 24 caracteres, por exemplo BEMVINDO10.' }, { k: 'type', l: 'Tipo', t: 'select', o: ['PERCENT', 'FIXED'], req: 1 },
    { k: 'value', l: 'Valor (% ou MT)', t: 'number', req: 1 }, { k: 'description', l: 'Descrição' }, { k: 'minOrderAmount', l: 'Compra mínima (MT)', t: 'number' },
    { k: 'maxDiscount', l: 'Desconto máximo (só %)', t: 'number' }, { k: 'usageLimit', l: 'Limite total de usos', t: 'number' }, { k: 'perUserLimit', l: 'Usos por cliente', t: 'number' },
    { k: 'firstOrderOnly', l: 'Só primeira compra', t: 'check' }, { k: 'expiresAt', l: 'Validade', t: 'date' },
  ],
  zone: [
    { k: 'name', l: 'Zona (ex.: Maputo Cidade)', req: 1 }, { k: 'fee', l: 'Taxa de entrega (MT)', t: 'number', req: 1 }, { k: 'freeAbove', l: 'Grátis acima de (MT)', t: 'number' },
    { k: 'etaDays', l: 'Dias de entrega', t: 'number' }, { k: 'active', l: 'Activa', t: 'check' },
  ],
  promo: [
    { k: 'productId', l: 'Produto', t: 'produto', req: 1 }, { k: 'salePrice', l: 'Preço promocional (MT)', t: 'number', req: 1 },
    { k: 'endsAt', l: 'Termina em', t: 'date', req: 1 }, { k: 'startsAt', l: 'Começa em', t: 'date' }, { k: 'label', l: 'Etiqueta (ex.: Black Friday)' },
  ],
};

export const ICO = { addr: 'pin', inst: 'clock', tick: 'chat', again: 'refresh', deals: 'tag', saved: 'bookmark', nprefs: 'sliders', rep: 'shield', verif: 'checkCircle', export: 'folder',
  scoup: 'tag', promo: 'megaphone', isett: 'sliders', zones: 'pin', rrev: 'star', pana: 'pulse', sdash: 'pulse', ainst: 'clock', aana: 'pulse', ainv: 'envelope' };
export const DESC = { addr: 'Onde recebes as suas encomendas', inst: 'Planos e parcelas', tick: 'Fala com a equipa Sokofy', again: 'Repete compras anteriores', deals: 'Preços reduzidos agora', saved: 'Publicações que guardaste',
  nprefs: 'O que pretende receber', rep: 'Denúncias que fez', verif: 'Pede o selo de loja verificada', export: 'Descarrega uma cópia dos seus dados', scoup: 'Códigos de desconto da sua loja', promo: 'Preços reduzidos por tempo limitado',
  isett: 'Aceitar compras a prestações', zones: 'Taxas e prazos de entrega por zona', rrev: 'Responda aos seus clientes', pana: 'Visitas e stock de cada produto', sdash: 'Resumo, visitas e saúde dos produtos' };

const sim = (msg, f) => async () => { if (typeof window !== 'undefined' && await perguntar(msg)) return f(); };
const url = (id) => `/produto/${id}`;

// Secções. `acoes(i)` devolve botões: { l, fn } corre e recarrega; { l, ver } mostra o detalhe (pedido a um endpoint); { l, href } abre uma página; { l, form: { titulo, campos, init, run } } abre um formulário.
export const SECOES = [
  { id: 'addr', role: 'any', title: 'Moradas', load: () => E.addresses.list(),
    name: (i) => i.label + (i.isDefault ? ' ★' : ''), sub: (i) => sub(i.recipientName, i.phone, i.line, i.city),
    acoes: (i) => [!i.isDefault && { l: 'Predefinida', fn: () => E.addresses.postDefault(i.id) }, { l: 'Editar', form: { titulo: 'Editar morada', campos: A.address, init: i, run: (b) => E.addresses.update(i.id, b) } },
      { l: 'Apagar', danger: 1, fn: sim('Apagar esta morada?', () => E.addresses.remove(i.id)) }],
    create: { l: 'Nova morada', campos: A.address, run: (b) => E.addresses.create(b) } },

  { id: 'inst', role: 'any', title: 'Compras em prestações', load: () => E.installments.list(),
    name: (i) => `Plano #${String(i.id).slice(0, 8)}`, sub: (i) => sub(i.status, i.total != null && mt(i.total), i.autoPay ? 'Débito automático' : ''), badge: (i) => i.status,
    acoes: (i) => [{ l: 'Detalhe', ver: () => E.installments.getById(i.id) },
      { l: 'Pagar', form: { titulo: 'Pagar parcela', campos: [{ k: 'pin', l: 'PIN da wallet', req: 1, pin: 1 }], run: (b) => E.installments.postPay(i.id, b) } },
      { l: i.autoPay ? 'Desligar débito auto.' : 'Ligar débito auto.', fn: () => E.installments.putAutopay(i.id, { enabled: !i.autoPay }) },
      { l: 'Repetir reembolso', fn: () => E.installments.postRefundRetry(i.id) }],
    toolbar: [{ l: 'Próximas parcelas', ver: () => E.installments.getUpcoming({ days: 60 }) }] },

  { id: 'tick', role: 'any', title: 'Suporte', load: () => E.support.getTickets(),
    name: (i) => i.subject, sub: (i) => sub(i.category, i.status, dt(i.updatedAt || i.createdAt)), badge: (i) => i.status,
    acoes: (i) => [{ l: 'Abrir conversa', ver: () => E.support.getTicketsById(i.id) },
      { l: 'Responder', form: { titulo: 'Responder', campos: [{ k: 'message', l: 'Mensagem', t: 'textarea', req: 1 }], run: (b) => E.support.postTicketsMessages(i.id, b) } },
      i.status !== 'CLOSED' && { l: 'Fechar', fn: sim('Fechar este pedido?', () => E.support.postTicketsClose(i.id)) }],
    create: { l: 'Novo pedido', campos: [{ k: 'subject', l: 'Assunto (mín. 4)', req: 1 }, { k: 'category', l: 'Categoria', t: 'select', o: ['ORDER', 'PAYMENT', 'ACCOUNT', 'PRODUCT', 'TECHNICAL', 'OTHER'] },
      { k: 'orderId', l: 'ID da encomenda (opcional)' }, { k: 'message', l: 'Mensagem', t: 'textarea', req: 1 }], run: (b) => E.support.postTickets(b) } },

  { id: 'again', role: 'any', title: 'Comprar de novo', load: () => E.orders.getBuyAgain(),
    name: (i) => first(i.title, i.name, i.product?.title, i.id), sub: (i) => sub(i.price != null && mt(i.price), i.bazarName), acoes: (i) => [{ l: 'Ver produto', href: url(i.productId || i.id) }] },

  { id: 'deals', role: 'any', title: 'Ofertas e promoções', load: () => E.products.getDeals({ limit: 30 }),
    name: (i) => first(i.title, i.name), sub: (i) => sub(i.salePrice != null && mt(i.salePrice), i.price != null && 'antes ' + mt(i.price)), acoes: (i) => [{ l: 'Ver', href: url(i.id) }] },

  { id: 'saved', role: 'any', title: 'Guardados', load: () => E.feed.getSaved(),
    name: (i) => first(i.title, i.content, i.targetType + ' ' + String(i.targetId || i.id).slice(0, 8)), sub: (i) => dt(i.createdAt) },

  { id: 'nprefs', role: 'any', title: 'Preferências de notificações', kv: 'prefs', load: () => E.notifications.getPreferences(),
    prefs: (d) => d.preferences || d, savePref: (k, v) => E.notifications.putPreferences({ [k]: v }) },

  { id: 'rep', role: 'any', title: 'As minhas denúncias', load: () => E.reports.getMine(),
    name: (i) => first(i.reason, i.type, 'Denúncia'), sub: (i) => sub(i.type, i.status, dt(i.createdAt)), badge: (i) => i.status },

  { id: 'verif', role: 'any', title: 'Verificação da conta', note: 'Pede o selo de loja verificada. O selo é atribuído cerca de 10 minutos depois do pagamento.',
    toolbar: [{ l: 'Pedir verificação', confirmar: 'Enviar pedido de verificação?', fn: async () => { const x = await E.users.postMeRequestVerification({}); return { message: x?.message || 'Pedido enviado.' }; } }] },

  { id: 'export', role: 'any', title: 'Os meus dados', note: 'Descarrega uma cópia de todos os seus dados (JSON).',
    toolbar: [{ l: 'Exportar os meus dados', fn: async () => { await descarregar('/users/me/export', {}, 'sokofy-os-meus-dados.json'); return { message: 'Ficheiro descarregado.', semRecarregar: 1 }; } }, { l: 'Bloqueados', ver: () => E.users.getBlocked() }] },

  // ═══ VENDEDOR ═══
  { id: 'scoup', role: 'SELLER', title: 'Os meus cupões', load: () => E.seller.getCoupons(),
    name: (i) => `${i.code} — ${i.type === 'PERCENT' ? i.value + '%' : mt(i.value)}`, sub: (i) => sub(i.active ? 'Activo' : 'Inactivo', `${i.usedCount ?? 0}${i.usageLimit ? '/' + i.usageLimit : ''} usos`, i.expiresAt && 'até ' + dia(i.expiresAt)),
    acoes: (i) => [i.active !== false && { l: 'Cartaz', cartaz: cartazCupao(i) }, { l: 'Usos', ver: () => E.seller.getCouponsRedemptions(i.id) },
      { l: 'Editar', form: { titulo: 'Editar cupão', campos: A.coupon.filter((f) => f.k !== 'code' && f.k !== 'type'), init: i, run: (b) => E.seller.patchCoupons(i.id, b) } },
      { l: i.active ? 'Desactivar' : 'Activar', fn: () => E.seller.patchCoupons(i.id, { active: !i.active }) },
      { l: 'Apagar', danger: 1, fn: sim('Apagar o cupão?', () => E.seller.delCoupons(i.id)) }],
    create: { l: 'Novo cupão', campos: A.coupon, run: (b) => E.seller.postCoupons(b) } },

  { id: 'promo', role: 'SELLER', title: 'Promoções', load: () => E.seller.getPromotions(),
    name: (i) => first(i.product?.title, i.product?.name, i.productId), sub: (i) => sub(mt(i.salePrice), i.label, 'até ' + dia(i.endsAt)),
    acoes: (i) => [{ l: 'Terminar', danger: 1, fn: sim('Terminar a promoção?', () => E.seller.delPromotions(i.productId)) }],
    create: { l: 'Nova promoção', campos: A.promo, run: (b) => { const { productId, ...rest } = b; return E.seller.putPromotions(productId, rest); } } },

  { id: 'isett', role: 'SELLER', title: 'Venda em prestações', kv: 'form', load: () => E.seller.getInstallmentsSettings(), prefs: (d) => d.settings || d,
    fields: [{ k: 'enabled', l: 'Aceitar prestações', t: 'check' }, { k: 'maxInstallments', l: 'Máx. de parcelas', t: 'number' }, { k: 'minOrderAmount', l: 'Compra mínima (MT)', t: 'number' },
      { k: 'downPaymentPct', l: 'Entrada (%)', t: 'number' }, { k: 'interestPct', l: 'Juro (%)', t: 'number' }, { k: 'frequencyDays', l: 'Dias entre parcelas', t: 'number' }],
    save: (b) => E.seller.putInstallmentsSettings(b),
    toolbar: [{ l: 'Planos recebidos', ver: () => E.seller.getInstallmentsPlans() }, { l: 'Resumo', ver: () => E.seller.getInstallmentsSummary() }] },

  { id: 'zones', role: 'SELLER', title: 'Zonas de entrega', load: () => E.seller.getDeliveryZones(),
    name: (i) => `${i.name} — ${mt(i.fee)}`, sub: (i) => sub(i.freeAbove != null && 'grátis acima de ' + mt(i.freeAbove), i.etaDays != null && i.etaDays + ' dias', i.active === false && 'Inactiva'),
    acoes: (i) => [{ l: 'Editar', form: { titulo: 'Editar zona', campos: A.zone, init: i, run: (b) => E.seller.patchDeliveryZones(i.id, b) } }, { l: 'Apagar', danger: 1, fn: sim('Apagar a zona?', () => E.seller.delDeliveryZones(i.id)) }],
    create: { l: 'Nova zona', campos: A.zone, run: (b) => E.seller.postDeliveryZones(b) } },

  { id: 'rrev', role: 'SELLER', title: 'Avaliações recebidas', load: () => E.reviews.list({ bazarId: 'me', limit: 30 }),
    estrelas: (i) => i.rating, name: (i) => first(i.user?.name, i.buyer?.name, 'Cliente'),
    sub: (i) => sub(i.comment, i.sellerReply && 'Respondeste: ' + i.sellerReply, dt(i.createdAt)),
    acoes: (i) => [{ l: i.sellerReply ? 'Editar resposta' : 'Responder', form: { titulo: 'Responder à avaliação', campos: [{ k: 'reply', l: 'A sua resposta (mín. 2)', t: 'textarea', req: 1 }], init: { reply: i.sellerReply }, run: (b) => E.reviews.postReply(i.id, b) } },
      i.sellerReply && { l: 'Apagar resposta', danger: 1, fn: sim('Apagar a sua resposta?', () => E.reviews.delReply(i.id)) }] },

  { id: 'pana', role: 'SELLER', title: 'Estatísticas por produto', load: () => E.products.getMine({ limit: 50 }),
    name: (i) => first(i.name, i.title, i.id), sub: (i) => sub(i.price != null && mt(i.price), i.views != null && i.views + ' visitas', i.stock != null && i.stock + ' em stock'),
    acoes: (i) => [{ l: 'Ver estatísticas', ver: () => E.seller.getProductsAnalytics(i.id) }, { l: 'Abrir', href: url(i.slug || i.id) }] },

  { id: 'sdash', role: 'SELLER', title: 'Painel da loja', kv: 'obj', load: () => E.seller.getDashboard(),
    toolbar: [{ l: 'Visualizações (30d)', ver: () => E.seller.getViewsSummary({ days: 30 }) }, { l: 'Saúde dos produtos', ver: () => E.seller.getProductsHealth() }] },

  // ═══ ADMIN (só leitura e convites; dinheiro e comandos ficam de fora de propósito) ═══
  { id: 'ainst', role: 'ADMIN', title: 'Prestações (visão geral)', kv: 'obj', load: () => E.admin.getInstallmentsOverview() },
  { id: 'aana', role: 'ADMIN', title: 'Analytics', kv: 'obj', load: () => E.admin.getAnalytics(), toolbar: [{ l: 'Saúde dos produtos', ver: () => E.admin.getProductsHealth() }, { l: 'Relatórios', ver: () => E.admin.getAnalyticsReports() }] },
  { id: 'ainv', role: 'ADMIN', title: 'Convites de revendedor', load: () => E.revendedor.getInvites(),
    name: (i) => first(i.email, i.token, i.id), sub: (i) => sub(i.status, dt(i.createdAt), i.expiresAt && 'expira ' + dia(i.expiresAt)),
    acoes: (i) => [{ l: 'Apagar', danger: 1, fn: sim('Apagar o convite?', () => E.revendedor.delInvites(i.id)) }],
    create: { l: 'Novo convite', campos: [{ k: 'email', l: 'Email (opcional)' }, { k: 'note', l: 'Nota' }], run: (b) => E.revendedor.postInvites(b) } },
];
export const GRUPOS = [['any', 'A minha conta'], ['SELLER', 'A minha loja'], ['ADMIN', 'Admin']];
