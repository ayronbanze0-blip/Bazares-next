import test from 'node:test';
import assert from 'node:assert/strict';
import { receita, estimativa } from '../lib/simuladores.js';
test('receita desconta a comissão', () => assert.deepEqual(receita(100, 250, 2), { bruta: 25000, comissao: 500, liquida: 24500 }));
test('sem histórico não há estimativa', () => assert.equal(estimativa([], 500), null));
test('estimativa usa só campanhas terminadas', () => {
  const x = { status: 'APROVADA', endsAt: '2026-01-01', paid: 100, views: 1000, clicks: 20 };
  assert.deepEqual(estimativa([x, { ...x, status: 'REJEITADA' }], 200), { vistas: 2000, cliques: 40, base: 1 });
});
