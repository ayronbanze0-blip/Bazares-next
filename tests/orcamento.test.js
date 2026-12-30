import test from 'node:test';
import assert from 'node:assert/strict';
import { textoOrcamento, numeroWa } from '../lib/orcamento.js';
test('pedido omite campos vazios', () => assert.equal(textoOrcamento({ servico: 'Logótipo', descricao: 'Para loja', orcamento: '', local: ' ', prazo: '2027-01-05' }), 'Pedido de orçamento: Logótipo\nPara loja\nPrazo: 05/01/2027'));
test('número para WhatsApp', () => { assert.equal(numeroWa('84 123 4567'), '258841234567'); assert.equal(numeroWa('+258 84 123 4567'), '258841234567'); assert.equal(numeroWa('123'), ''); });
