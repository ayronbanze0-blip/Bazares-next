import test from 'node:test';
import assert from 'node:assert/strict';
import { moduloDe } from '../lib/notificacoes-modulos.js';
test('módulo pelo destino', () => {
  assert.equal(moduloDe('/vagas?abrir=1'), 'jobs');
  assert.equal(moduloDe('/pro'), 'pro');
  assert.equal(moduloDe('/produto/x'), '');
});
