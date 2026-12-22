// Compra segura (escrow): fases, acções por papel, QR e erros. lib/escrow.js não tem imports.
//   node --test tests/escrow.test.js
const { test } = require('node:test');
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '../lib/escrow.js'), 'utf8').replace(/^export\s+/gm, '');
const ctx = { Date, Math, Number, String, RegExp, Array };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.E = { eSegura, fase, PASSOS, indicePasso, acoes, textoFase, qrConteudo, lerQr, chaveIdem, codigoErro, mudaEstado, motivosCancelar, MOTIVOS_DISPUTA };', ctx);
const E = ctx.E;
const ID = '123e4567-e89b-12d3-a456-426614174000';
const ac = (o, p) => E.acoes(o, p).map((a) => a.act).join(',');

test('só encomendas SEGURA entram no fluxo', () => {
  assert.strictEqual(E.eSegura({ paymentMode: 'SEGURA' }), true);
  assert.strictEqual(E.eSegura({ paymentMode: 'ENTREGA' }), false);
  assert.strictEqual(E.eSegura(null), false);
});

test('fases: pendente → aceite → retido → concluído', () => {
  assert.strictEqual(E.fase({ status: 'PENDENTE' }).key, 'pendente');
  assert.strictEqual(E.fase({ status: 'ACEITE' }).key, 'por-pagar');
  assert.strictEqual(E.fase({ status: 'ACEITE', escrowState: 'RETIDO' }).key, 'retido');
  assert.strictEqual(E.fase({ status: 'ENTREGUE', escrowState: 'LIBERTADO' }).key, 'concluido');
  assert.strictEqual(E.fase({ status: 'ACEITE', escrowState: 'CONGELADO' }).key, 'disputa');
});

test('fases canceladas: recusado, expirado, reembolsado, cancelado', () => {
  assert.strictEqual(E.fase({ status: 'CANCELADA', closedKind: 'RECUSADO' }).key, 'recusado');
  assert.strictEqual(E.fase({ status: 'CANCELADA', closedKind: 'EXPIRADO', escrowState: 'REEMBOLSADO' }).sub, 'O prazo terminou e o dinheiro foi devolvido.');
  assert.strictEqual(E.fase({ status: 'CANCELADA', escrowState: 'REEMBOLSADO' }).label, 'Reembolsado');
  assert.strictEqual(E.fase({ status: 'CANCELADA' }).label, 'Cancelado');
});

test('acções do vendedor por fase', () => {
  assert.strictEqual(ac({ status: 'PENDENTE' }, 'vendedor'), 'accept,reject');
  assert.strictEqual(ac({ status: 'ACEITE' }, 'vendedor'), 'reject');
  assert.strictEqual(ac({ status: 'ACEITE', escrowState: 'RETIDO' }, 'vendedor'), 'release,dispute,cancel');
  assert.strictEqual(ac({ status: 'ACEITE', escrowState: 'CONGELADO' }, 'vendedor'), '', 'em disputa só o admin decide');
  assert.strictEqual(ac({ status: 'ENTREGUE' }, 'vendedor'), '');
});

test('acções do comprador por fase', () => {
  assert.strictEqual(ac({ status: 'PENDENTE' }, 'comprador'), 'cancel');
  assert.strictEqual(ac({ status: 'ACEITE' }, 'comprador'), 'pay,cancel');
  assert.strictEqual(ac({ status: 'ACEITE', escrowState: 'RETIDO' }, 'comprador'), 'code,dispute,cancel');
  assert.strictEqual(ac({ status: 'ACEITE', escrowState: 'CONGELADO' }, 'comprador'), 'code');
  assert.strictEqual(ac({ status: 'CANCELADA' }, 'comprador'), '');
});

test('o vendedor nunca vê "pagar" nem o comprador "libertar"', () => {
  for (const o of [{ status: 'PENDENTE' }, { status: 'ACEITE' }, { status: 'ACEITE', escrowState: 'RETIDO' }]) {
    assert.ok(!ac(o, 'vendedor').includes('pay') && !ac(o, 'vendedor').includes('code'));
    assert.ok(!ac(o, 'comprador').includes('release') && !ac(o, 'comprador').includes('accept'));
  }
});

test('passos: índice por fase (disputa fica em "pago e retido")', () => {
  assert.strictEqual(E.indicePasso({ status: 'PENDENTE' }), 0);
  assert.strictEqual(E.indicePasso({ status: 'ACEITE' }), 1);
  assert.strictEqual(E.indicePasso({ status: 'ACEITE', escrowState: 'RETIDO' }), 2);
  assert.strictEqual(E.indicePasso({ status: 'ACEITE', escrowState: 'CONGELADO' }), 2);
  assert.strictEqual(E.indicePasso({ status: 'ENTREGUE' }), 3);
  assert.strictEqual(E.PASSOS.length, 4);
});

test('QR: ida e volta, e rejeita lixo, outra forma e códigos errados', () => {
  const txt = E.qrConteudo({ id: ID }, '123456');
  assert.strictEqual(txt, `BZ1|${ID}|123456`);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.lerQr(txt))), { orderId: ID, code: '123456' });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.lerQr(`  ${txt}\n`))), { orderId: ID, code: '123456' });
  for (const mau of ['', null, undefined, 'https://exemplo.com', `BZ1|${ID}|12345`, `BZ1|${ID}|1234567`, `BZ1|${ID}|12345a`, `BZ2|${ID}|123456`, `BZ1|curto|123456`]) assert.strictEqual(E.lerQr(mau), null, String(mau));
});

test('chave de idempotência: prefixo e unicidade', () => {
  const a = E.chaveIdem(), b = E.chaveIdem();
  assert.match(a, /^pay-[a-z0-9]{10,}$/);
  assert.notStrictEqual(a, b);
});

test('códigos de erro do servidor', () => {
  assert.strictEqual(E.codigoErro({ data: { code: 'PIN_NOT_SET' } }), 'PIN_NOT_SET');
  assert.strictEqual(E.codigoErro({ code: 'CODE_LOCKED' }), 'CODE_LOCKED');
  assert.strictEqual(E.codigoErro({ data: { error: { code: 'X' } } }), 'X');
  assert.strictEqual(E.codigoErro(null), '');
  for (const c of ['CODE_LOCKED', 'DELIVERY_WINDOW_EXPIRED', 'ORDER_IN_DISPUTE', 'PAY_WINDOW_EXPIRED']) assert.ok(E.mudaEstado(c));
  assert.ok(!E.mudaEstado('PIN_NOT_SET') && !E.mudaEstado(''));
});

test('motivos: cancelar por papel e disputa com 5 opções', () => {
  assert.ok(E.motivosCancelar('comprador').length >= 4 && E.motivosCancelar('vendedor').length >= 4);
  assert.notDeepStrictEqual(Array.from(E.motivosCancelar('comprador')), Array.from(E.motivosCancelar('vendedor')));
  assert.strictEqual(E.MOTIVOS_DISPUTA.length, 5);
});

test('texto por papel muda (comprador ≠ vendedor) em todas as fases', () => {
  for (const o of [{ status: 'PENDENTE' }, { status: 'ACEITE' }, { status: 'ACEITE', escrowState: 'RETIDO' }, { status: 'ENTREGUE' }]) assert.notStrictEqual(E.textoFase(o, 'comprador'), E.textoFase(o, 'vendedor'));
});
