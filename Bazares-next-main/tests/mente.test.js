// Testes da Mente v3 — carrega www/js/mente.js num contexto limpo (sem browser).
//   node --test tests/mente.test.js
const { test } = require('node:test');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '../lib/mente.js'), 'utf8').replace('const Mente = (function', 'globalThis.Mente = (function').replace('export default Mente;', '');
function carregar() {
  const ctx = { console, setTimeout, clearTimeout, Date, JSON, Math, Object, Array, Promise, Number, String, RegExp, isFinite, parseInt };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return ctx.Mente;
}
const M = carregar();
const H = 3600000;
const agora = new Date('2026-10-25T12:00:00Z');
const atras = (h) => new Date(agora.getTime() - h * H).toISOString();

test('versão 3 e auto-teste das regras', () => {
  assert.strictEqual(M.versao, 3);
  const s = M.saude();
  assert.strictEqual(s.problemas.length, 0, s.problemas.join(' | '));
  assert.ok(s.ok);
  ['encomenda', 'disputa', 'deposito', 'levantamento', 'parcela'].forEach((n) => assert.ok(M.maquinas.lista().includes(n), n));
});

test('v2 continua igual: encomendas, quantidade, telefone', () => {
  const o = { status: 'PENDENTE', buyerId: 'b', sellerId: 's' };
  assert.ok(M.encomenda.pode(o, 'ACEITE', 'SELLER').ok);
  assert.ok(!M.encomenda.pode(o, 'ENTREGUE', 'SELLER').ok);
  assert.ok(!M.encomenda.pode({ status: 'EM_ENTREGA' }, 'CANCELADA', 'BUYER').ok);
  assert.strictEqual(M.valida.quantidade(5, { stock: 3 }).correcao.valor, 3);
  assert.strictEqual(M.valida.telefoneMZ('84 123 4567').metodo, 'MPESA');
  assert.strictEqual(M.valida.telefoneMZ('+258 86 123 4567').metodo, 'EMOLA');
  assert.ok(!M.valida.telefoneMZ('12345').ok);
});

test('validações novas', () => {
  const v = M.valida;
  assert.ok(v.pin('4821').ok);
  assert.ok(!v.pin('12').ok);
  assert.ok(!v.pin('1234', { novo: true }).ok);
  assert.ok(!v.pin('1111', { novo: true }).ok);
  assert.ok(v.pin('1234').ok);                       // PIN existente: só o formato
  assert.ok(typeof v.senha === 'function' && typeof v.url === 'function');   // da v3: não foram substituídas
  assert.strictEqual(v.cupao(' black friday ').valor, 'BLACKFRIDAY');   // o servidor também remove espaços e põe maiúsculas
  assert.strictEqual(v.cupao('promo-10').valor, 'PROMO-10');
  assert.ok(!v.cupao('ab').ok);
  assert.strictEqual(v.deposito('1 500,50').valor, 1500.5);
  assert.ok(!v.deposito('5').ok);
  assert.strictEqual(v.deposito('5').correcao.valor, 10);
  assert.ok(!v.deposito('200000').ok);
  assert.ok(!v.deposito('10,123').ok);
  const t = v.transferencia(500, { saldo: 120 });
  assert.ok(!t.ok); assert.strictEqual(t.correcao.valor, 120);
  assert.ok(!v.parcelas(7, { max: 6 }).ok);
  assert.strictEqual(v.parcelas(7, { max: 6 }).correcao.valor, 6);
  assert.ok(!v.avaliacao(0).ok && v.avaliacao(5).ok && !v.avaliacao(4.5).ok);
  assert.ok(!v.coordenadas(100, 0).ok && v.coordenadas(-25.9, 32.5).ok);
  assert.ok(v.ficheiro({ tipo: 'image/png', tamanho: 2 * 1048576 }).ok);
  assert.ok(!v.ficheiro({ tipo: 'image/png', tamanho: 11 * 1048576 }).ok);
  assert.ok(!v.ficheiro({ tipo: 'video/mp4', tamanho: 70 * 1048576 }).ok);
  assert.ok(v.ficheiro({ tipo: 'video/mp4', tamanho: 70 * 1048576 }, { editor: true }).ok);
  assert.ok(!v.ficheiro({ tipo: 'application/pdf', tamanho: 10 }).ok);
  // via esquema de campos
  const r = v.campos({ pin: { tipo: 'pin', obrigatorio: true }, cupom: { tipo: 'cupao' } }, { pin: '12', cupom: 'ola-1' });
  assert.ok(!r.ok); assert.ok(r.erros.pin); assert.strictEqual(r.valores.cupom, 'OLA-1');
});

test('disputa: prazos como o servidor', () => {
  const D = M.disputa;
  assert.ok(D.podeAbrir({ status: 'ENTREGUE', deliveredAt: atras(24) }, 'DAMAGED', { agora }).ok);
  assert.ok(!D.podeAbrir({ status: 'ENTREGUE', deliveredAt: atras(24 * 8) }, 'DAMAGED', { agora }).ok);
  assert.ok(!D.podeAbrir({ status: 'EM_ENTREGA', updatedAt: atras(24) }, 'NOT_RECEIVED', { agora }).ok);
  assert.ok(D.podeAbrir({ status: 'EM_ENTREGA', updatedAt: atras(24 * 4) }, 'NOT_RECEIVED', { agora }).ok);
  assert.ok(!D.podeAbrir({ status: 'EM_ENTREGA', updatedAt: atras(24 * 9) }, 'DAMAGED', { agora }).ok);
  assert.ok(!D.podeAbrir({ status: 'PENDENTE' }, 'OTHER', { agora }).ok);
  assert.ok(!D.podeAbrir({ status: 'ENTREGUE', deliveredAt: atras(1), dispute: { id: 'x' } }, 'OTHER', { agora }).ok);
  assert.ok(D.pode({ status: 'OPEN' }, 'SELLER_RESPONDED', 'SELLER').ok);
  assert.ok(D.pode({ status: 'SELLER_RESPONDED' }, 'CANCELLED', 'BUYER').ok);
  assert.ok(!D.pode({ status: 'RESOLVED_REFUND' }, 'CANCELLED', 'BUYER').ok);
  assert.ok(!D.validar({ motivo: 'X', descricao: 'curta', evidencias: [] }).ok);
  const ok = D.validar({ motivo: 'DAMAGED', descricao: 'Chegou partido na caixa.', evidencias: ['https://a.co/x.jpg'] });
  assert.ok(ok.ok, JSON.stringify(ok.erros));
  assert.ok(!D.validar({ motivo: 'DAMAGED', descricao: 'Chegou partido na caixa.', evidencias: ['1', '2', '3', '4', '5', '6'] }).ok);
});

test('encomenda.jaCriada evita duplicados', () => {
  const minhas = [
    { id: 'o1', status: 'PENDENTE', createdAt: atras(0.05), items: [{ productId: 'p1', qty: 2 }] },
    { id: 'o2', status: 'CANCELADA', createdAt: atras(0.05), items: [{ productId: 'p9', qty: 1 }] },
    { id: 'o3', status: 'ENTREGUE', createdAt: atras(48), items: [{ productId: 'p7', qty: 1 }] }
  ];
  assert.ok(M.encomenda.jaCriada(minhas, { itens: [{ productId: 'p1', qty: 2 }], agora }).criada);
  assert.ok(!M.encomenda.jaCriada(minhas, { itens: [{ productId: 'p1', qty: 3 }], agora }).criada);   // quantidade diferente
  assert.ok(!M.encomenda.jaCriada(minhas, { itens: [{ productId: 'p9', qty: 1 }], agora }).criada);   // cancelada não conta
  assert.ok(!M.encomenda.jaCriada(minhas, { itens: [{ productId: 'p7', qty: 1 }], agora }).criada);   // antiga
  assert.ok(!M.encomenda.jaCriada([], { itens: [], agora }).criada);
});

test('checkout.diagnosticar usa os códigos do servidor', () => {
  const C = M.checkout;
  const base = { userId: 'u', modo: 'ENTREGA', morada: 'Rua X', telefone: '841234567', itens: [{ productId: 'p1', nome: 'Camisola', qty: 1, stock: 5, ativo: true, sellerId: 's1', bazar: 'Loja A' }] };
  const bom = C.diagnosticar(base);
  assert.ok(bom.podeEnviar && bom.ok, JSON.stringify(bom.problemas));

  const cod = (d) => d.problemas.map((p) => p.codigo);
  assert.ok(cod(C.diagnosticar({ ...base, morada: '' })).includes('ADDRESS_REQUIRED'));
  assert.ok(cod(C.diagnosticar({ ...base, telefone: '' })).includes('PHONE_REQUIRED'));
  const feio = C.diagnosticar({ ...base, telefone: '12345' });
  assert.ok(feio.podeEnviar && cod(feio).includes('PHONE_FORMAT'));   // só aviso
  assert.ok(cod(C.diagnosticar({ ...base, modo: 'CRIPTO' })).includes('PAYMENT_MODE_INVALID'));
  assert.ok(cod(C.diagnosticar({ ...base, itens: [] })).includes('EMPTY_CART'));
  assert.ok(cod(C.diagnosticar({ ...base, userId: 's1' })).includes('OWN_PRODUCT'));
  assert.ok(cod(C.diagnosticar({ ...base, bloqueados: ['s1'] })).includes('SELLER_BLOCKED'));

  const sem = C.diagnosticar({ ...base, itens: [{ ...base.itens[0], qty: 9, stock: 3 }] });
  assert.ok(!sem.podeEnviar && cod(sem).includes('PRODUCT_OUT_OF_STOCK'));
  const esg = C.diagnosticar({ ...base, itens: [{ ...base.itens[0], stock: 0 }] });
  assert.ok(esg.problemas[0].accao.remover === 'p1');
  const off = C.diagnosticar({ ...base, itens: [{ ...base.itens[0], ativo: false }] });
  assert.ok(cod(off).includes('PRODUCT_UNAVAILABLE'));

  const zona = C.diagnosticar({ ...base, zonas: { s1: { existem: true, escolhida: null } } });
  assert.ok(cod(zona).includes('DELIVERY_ZONE_REQUIRED'));
  const zona2 = C.diagnosticar({ ...base, zonas: { s1: { existem: true, escolhida: 'z9', validas: ['z1'] } } });
  assert.ok(cod(zona2).includes('DELIVERY_ZONE_INVALID'));
  assert.ok(C.diagnosticar({ ...base, zonas: { s1: { existem: true, escolhida: 'z1', validas: ['z1'] } } }).podeEnviar);

  assert.ok(cod(C.diagnosticar({ ...base, cupao: { codigo: 'ab' } })).includes('COUPON_INVALID'));
  assert.ok(cod(C.diagnosticar({ ...base, cupao: { codigo: 'PROMO10', sellerId: 'outro' } })).includes('COUPON_NOT_APPLICABLE'));
  assert.ok(C.diagnosticar({ ...base, cupao: { codigo: 'PROMO10', sellerId: 's1' } }).podeEnviar);

  const cart = C.diagnosticar({ ...base, modo: 'CARTEIRA', saldo: 100, pagarAgora: 350, temPin: false });
  assert.ok(cod(cart).includes('PIN_NOT_SET') && cod(cart).includes('INSUFFICIENT_FUNDS'));
  assert.strictEqual(cart.problemas.find((p) => p.codigo === 'INSUFFICIENT_FUNDS').accao.params.carregar, 250);
  assert.ok(C.diagnosticar({ ...base, modo: 'CARTEIRA', saldo: 500, pagarAgora: 350, temPin: true }).podeEnviar);
  assert.ok(cod(C.diagnosticar({ ...base, modo: 'PARCELAS', parcelas: '', saldo: 500, pagarAgora: 100, temPin: true })).includes('INSTALLMENT_BAD_COUNT'));
  assert.ok(!C.diagnosticar({ ...base, modo: 'PARCELAS', parcelas: 8, parcelasMax: 6, saldo: 500, pagarAgora: 100, temPin: true }).podeEnviar);
});

test('checkout.corrigir ajusta e remove sem mexer no original', () => {
  const itens = [
    { productId: 'a', nome: 'A', qty: 9, stock: 3, ativo: true, sellerId: 's' },
    { productId: 'b', nome: 'B', qty: 1, stock: 0, ativo: true, sellerId: 's' },
    { productId: 'c', nome: 'C', qty: 1, stock: 4, ativo: true, sellerId: 's' }
  ];
  const d = M.checkout.diagnosticar({ userId: 'u', morada: 'x', telefone: '841234567', itens });
  const r = M.checkout.corrigir(itens, d);
  assert.strictEqual(JSON.stringify(r.itens.map((i) => [i.productId, i.qty])), JSON.stringify([['a', 3], ['c', 1]]));
  assert.strictEqual(r.alteracoes.length, 2);
  assert.strictEqual(itens[0].qty, 9);   // original intacto
  assert.ok(M.checkout.diagnosticar({ userId: 'u', morada: 'x', telefone: '841234567', itens: r.itens }).podeEnviar);
});

test('erros.explicar traduz código, rede e incerteza', () => {
  const E = M.erros;
  const stock = E.explicar({ status: 400, code: 'PRODUCT_OUT_OF_STOCK', message: 'x' });
  assert.strictEqual(stock.titulo, 'Sem stock suficiente');
  assert.strictEqual(stock.accao.pagina, 'cart.html');
  assert.ok(!stock.incerto);
  const srv = E.explicar({ status: 500, code: 'INTERNAL_ERROR' }, { escrita: true });
  assert.ok(srv.incerto && srv.repetivel && srv.nivel === 'servidor');
  assert.ok(!E.explicar({ status: 500 }, { escrita: false }).incerto);
  const to = E.explicar({ networkError: true, uncertain: true, message: 'demorou' });
  assert.ok(to.incerto && to.nivel === 'rede');
  const rl = E.explicar({ status: 429, rateLimited: true, retryAfter: 12 });
  assert.strictEqual(rl.esperarS, 12);
  assert.ok(/12 s/.test(rl.razao));
  assert.strictEqual(E.explicar({ status: 400, code: 'NAO_EXISTE', message: 'Mensagem do servidor' }).razao, 'Mensagem do servidor');
  E.explicar.registar('MEU_CODIGO', { titulo: 'Meu', texto: 'Texto meu' });
  assert.strictEqual(E.explicar({ status: 400, code: 'MEU_CODIGO' }).titulo, 'Meu');
});

test('erros.tratar: verifica antes de repetir (anti-duplicado)', async () => {
  let repetiu = 0, verificou = 0;
  const r = await M.erros.tratar({ status: 500, code: 'INTERNAL_ERROR' }, {
    escrita: true,
    verificar: async () => { verificou++; return { criada: true }; },
    repetir: async () => { repetiu++; }
  });
  assert.ok(r.ok && r.jaFeito);
  assert.strictEqual(verificou, 1); assert.strictEqual(repetiu, 0);

  // verificação diz que NÃO foi criada → pergunta (sem Modal nem confirm → null) → não repete sozinho
  const r2 = await M.erros.tratar({ status: 500 }, { escrita: true, verificar: async () => ({ criada: false }), repetir: async () => { repetiu++; } });
  assert.ok(!r2.ok); assert.strictEqual(repetiu, 0);

  // sem diálogo disponível: NÃO diz que perguntou (a página tem de mostrar a razão)
  assert.ok(!r2.perguntou);
  // erro conhecido sem acção possível → devolve sem perguntar
  const r3 = await M.erros.tratar({ status: 400, code: 'OWN_PRODUCT' }, {});
  assert.ok(!r3.ok && r3.erro.codigo === 'OWN_PRODUCT');
});

test('tentar: só repete o que é seguro', async () => {
  let n = 0;
  const v = await M.tentar(async () => { if (++n < 3) throw { networkError: true }; return 'ok'; }, { idempotente: true, baseMs: 1 });
  assert.strictEqual(v, 'ok'); assert.strictEqual(n, 3);
  n = 0;
  await assert.rejects(M.tentar(async () => { n++; throw { networkError: true }; }, { baseMs: 1 }));       // não idempotente
  assert.strictEqual(n, 1);
  n = 0;
  await assert.rejects(M.tentar(async () => { n++; throw { status: 400, code: 'X' }; }, { idempotente: true, baseMs: 1 }));
  assert.strictEqual(n, 1);                                                                                 // 4xx nunca repete
  n = 0;
  await assert.rejects(M.tentar(async () => { n++; throw { networkError: true, uncertain: true }; }, { idempotente: true, baseMs: 1 }));
  assert.strictEqual(n, 1);                                                                                 // incerto nunca repete
});

test('análises novas', () => {
  const A = M.analisar;
  assert.ok(A.carteira({ hasPin: false }).some((x) => x.id === 'sem-pin'));
  const bloq = A.carteira({ hasPin: true, pinLockedUntil: new Date(agora.getTime() + 12 * 60000).toISOString() }, { agora });
  assert.ok(bloq[0].nivel === 'urgente' && /12 min/.test(bloq[0].texto));
  assert.ok(A.carteira({ hasPin: true, balance: 20 }).some((x) => x.id === 'saldo-baixo'));
  assert.ok(A.carteira({ hasPin: true, balance: -5 })[0].nivel === 'urgente');

  const plano = { installments: [{ status: 'ATRASADA', amount: 300 }, { status: 'PENDENTE', amount: 200, dueDate: new Date(agora.getTime() + 2 * 86400000).toISOString() }] };
  const ps = A.parcelas(plano, { agora });
  assert.strictEqual(ps[0].nivel, 'urgente');
  assert.ok(ps.some((x) => /vence em 2 dias/.test(x.texto)), JSON.stringify(ps));

  assert.strictEqual(A.disputa({ status: 'OPEN', createdAt: atras(50) }, { papel: 'SELLER', agora })[0].nivel, 'urgente');
  assert.strictEqual(A.disputa({ status: 'OPEN', createdAt: atras(2) }, { papel: 'SELLER', agora })[0].nivel, 'aviso');
  assert.strictEqual(A.disputa({ status: 'OPEN', createdAt: atras(2) }, { papel: 'BUYER', agora }).length, 0);

  const car = A.checkout({ morada: '', telefone: '', itens: [] });
  assert.ok(car.length >= 2 && car[0].nivel === 'urgente');
  // as análises da v3 (loja/perfil/carrinho/produto) continuam a existir e a funcionar
  assert.ok(typeof A.loja === 'function' && typeof A.perfil === 'function' && typeof A.carrinho === 'function');
});

test('analisar.resumo junta tudo, do mais grave ao menos', () => {
  const r = M.analisar.resumo({
    encomendas: [{ id: 'o1', status: 'PENDENTE', createdAt: atras(30), sellerId: 's', buyerId: 'b', items: [{ qty: 1 }] }],
    produtos: [{ id: 'p1', stock: 0, active: true, images: [{}], description: 'x'.repeat(40) }],
    carteira: { hasPin: false },
    perfil: { avatarUrl: 'x', phone: '1', bio: 'b', emailVerified: true }
  }, { uid: 's', agora, max: 10 });
  assert.ok(r.total >= 3);
  assert.strictEqual(r.maisGrave.nivel, 'urgente');
  assert.strictEqual(r.maisGrave.origem, 'encomenda');
  assert.strictEqual(r.maisGrave.refId, 'o1');
  const niveis = r.alertas.map((a) => a.nivel);
  const ordem = { urgente: 3, aviso: 2, info: 1 };
  for (let i = 1; i < niveis.length; i++) assert.ok(ordem[niveis[i - 1]] >= ordem[niveis[i]]);
  assert.strictEqual(r.contagem.urgente + r.contagem.aviso + r.contagem.info, r.total);
});

test('sugestões novas e ordenação', () => {
  const s = M.sugerir({ parcelasEmAtraso: 1, disputasPorResponder: 2, produtosEsgotados: 3, temPin: false, emailVerificado: false, temBazar: false, saldo: 400, carrinhoItens: 2 }, null);
  const ids = s.map((x) => x.id);
  ['parcelas-atraso', 'disputas-responder', 'repor-stock', 'definir-pin', 'verificar-email', 'criar-bazar', 'levantar-saldo', 'finalizar-compra'].forEach((id) => assert.ok(ids.includes(id), id));
  assert.strictEqual(ids[0], 'parcelas-atraso');
  for (let i = 1; i < s.length; i++) assert.ok(s[i - 1].score >= s[i].score);
  assert.strictEqual(M.sugerir({ temPin: true, emailVerificado: true, temBazar: true }, null).length, 0);
  const com = M.sugerir({ produtosEsgotados: 1 }, { intencao: 'vender', confianca: 0.9 });
  assert.strictEqual(com[0].score, 80);   // 65 + 15 por coincidir com a intenção
});

test('máquinas: depósito (cancelar), levantamento (v3), parcela', () => {
  const m = (n) => M.maquinas.obter(n);
  assert.ok(m('deposito').pode({ status: 'PROCESSANDO' }, 'FALHADA', 'USER').ok);
  assert.ok(m('deposito').pode({ status: 'PENDENTE' }, 'REJEITADO', 'USER').ok);
  assert.ok(!m('deposito').pode({ status: 'APROVADO' }, 'FALHADA', 'USER').ok);
  assert.ok(!m('deposito').pode({ status: 'PENDENTE' }, 'APROVADO', 'USER').ok);   // aprovar é do admin
  assert.ok(m('deposito').pode({ status: 'PENDENTE' }, 'APROVADO', 'ADMIN').ok);
  assert.ok(m('levantamento').pode({ status: 'PENDENTE' }, 'PAGO', 'ADMIN').ok);
  assert.ok(m('levantamento').pode({ status: 'PENDENTE' }, 'CANCELADO', 'USER').ok);
  assert.ok(!m('levantamento').pode({ status: 'PENDENTE' }, 'PAGO', 'USER').ok);
  assert.ok(m('parcela').pode({ status: 'ATRASADA' }, 'PAGA', 'BUYER').ok);
  assert.ok(!m('parcela').pode({ status: 'PAGA' }, 'PENDENTE', 'BUYER').ok);
  assert.ok(/Em atraso/.test(m('parcela').explicar({ status: 'ATRASADA' }, 'BUYER')));
});

test('o autoteste da v3 continua a passar junto com a v3.1', () => {
  const r = M.autoteste();
  assert.ok(r.ok, JSON.stringify(r));
  assert.ok(M.saude().ok);
});

test('formatar', () => {
  const F = M.formatar;
  assert.strictEqual(F.mt(15000), '15 000 MT');
  assert.strictEqual(F.relativo(atras(5), agora), 'há 5 horas');
  assert.strictEqual(F.relativo(atras(0.01), agora), 'agora mesmo');
  assert.strictEqual(F.relativo(atras(30 / 60), agora), 'há 30 minutos');
  assert.strictEqual(F.relativo(new Date(agora.getTime() + 72 * H), agora), 'em 3 dias');
  assert.strictEqual(F.lista(['a', 'b', 'c']), 'a, b e c');
  assert.strictEqual(F.lista(['a']), 'a');
  assert.strictEqual(F.relativo('lixo', agora), '');
});

test('estado() e plugins não rebentam', () => {
  const e = M.estado();
  assert.strictEqual(e.versao, 3); assert.ok(e.saude); assert.ok(e.errosConhecidos > 20);
  M.usar((Mente) => Mente.regras.definir('teste', 'x', () => 'falhou'));
  assert.strictEqual(M.regras.avaliar('teste', {}).razao, 'falhou');
  M.usar(() => { throw new Error('plugin mau'); });   // nunca lança para fora
});
