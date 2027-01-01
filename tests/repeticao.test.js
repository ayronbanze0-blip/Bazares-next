const test = require('node:test');
const assert = require('node:assert');
const carregar = () => import('../lib/repeticao.js');
const loja = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test('só leituras e envios com chave se repetem sozinhos', async () => {
  const { politica } = await carregar();
  assert.equal(politica('GET').tries, 3);
  assert.equal(politica('POST', { idempotencyKey: 'abc' }).tries, 3);
  assert.equal(politica('POST', { text: 'olá' }).tries, 1);
  assert.equal(politica('POST').timeout, 60000);
  assert.equal(politica('DELETE').tries, 1);
  assert.equal(politica('POST', {}, { tries: 2, timeout: 90000 }).tries, 2);
});

test('a mesma compra mantém a chave; outra compra, outra conta, prazo ou conclusão mudam-na', async () => {
  const { chaveDaCompra, esquecerCompra } = await carregar();
  const l = loja(), itens = [{ productId: 'p1', qty: 1 }];
  const k = chaveDaCompra('u1', itens, l, 1000);
  assert.match(k, /^[A-Za-z0-9._-]{8,64}$/);
  assert.equal(chaveDaCompra('u1', itens, l, 2000), k);
  assert.notEqual(chaveDaCompra('u1', [{ productId: 'p1', qty: 2 }], l, 3000), k);
  const outra = chaveDaCompra('u2', itens, l, 4000);
  assert.notEqual(chaveDaCompra('u2', itens, l, 4000 + 31 * 60000), outra);
  const antes = chaveDaCompra('u1', itens, l, 5000);
  esquecerCompra(l);
  assert.notEqual(chaveDaCompra('u1', itens, l, 6000), antes);
});
