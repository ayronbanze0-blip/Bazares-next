import test from 'node:test';
import assert from 'node:assert/strict';
import { destino } from '../lib/notificacoes.js';

const casos = [
  ['/ads', '/ads'], ['/eventos', '/eventos'], ['/carteira', '/carteira'], ['/vagas?aba=minhas', '/vagas?aba=minhas'],
  ['/business?folha=pedidos', '/business?folha=pedidos'], ['/wallet', '/carteira'], ['/products/7', '/produto/7'],
  ['/support/7', '/suporte'], ['/admin/disputes', '/admin/disputas'], ['amigos.html?tab=pedidos', '/amigos?tab=pedidos'],
  ['pessoa.html?id=7', '/pessoa/7'], ['comunidade.html?id=x', '/comunidades/x'], ['support.html', '/suporte'],
  ['finance.html', '/financas'], ['home.html?announcement=7', '/'], ['./wallet.html', '/carteira'],
  ['order-detail.html?id=7', '/encomendas/7'], ['//outro.site', null], ['desconhecida.html', null],
];
test('cada link do backend abre a rota certa', () => {
  for (const [link, esperado] of casos) assert.equal(destino({ link }), esperado, link);
});
