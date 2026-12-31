import test from 'node:test';
import assert from 'node:assert/strict';
import { rendimentos } from '../lib/rendimentos.js';
test('soma bruto, comissão e líquido', () => {
  const r = rendimentos([{ title: 'A', purchases: [{ price: 100, fee: 2 }, { price: 50, fee: 1 }] }, { title: 'B' }]);
  assert.deepEqual([r.bruto, r.comissao, r.liquido, r.vendas.length], [150, 3, 147, 2]);
});
