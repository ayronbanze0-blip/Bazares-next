import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardarCadeia, lerCadeia, folhaDoLink } from '../lib/cadeia-memoria.js';

const m = new Map();
globalThis.sessionStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };

test('guarda e repõe a cadeia; rejeita ecrãs desconhecidos e funções', () => {
  const pilha = [{ id: 'financas', p: {}, chave: 'financas-0' }];
  guardarCadeia('a', pilha);
  assert.deepEqual(lerCadeia('a', { financas: 1 }), pilha);
  assert.deepEqual(lerCadeia('a', {}), []);
  guardarCadeia('a', [{ id: 'financas', p: { f: () => 1 } }]);
  assert.deepEqual(lerCadeia('a', { financas: 1 }), []);
});

test('link directo só abre ecrãs permitidos', () => {
  assert.equal(folhaDoLink('?folha=vagas', ['vagas']), 'vagas');
  assert.equal(folhaDoLink('?folha=admin', ['vagas']), null);
});
