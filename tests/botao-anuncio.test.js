import test from 'node:test';
import assert from 'node:assert/strict';
import { lerBotao, comBotao } from '../lib/botao-anuncio.js';

test('botão do anúncio: vem do destino quando não há escolha', () => {
  assert.equal(lerBotao('https://x.co/produto/1').rotulo, 'Comprar agora');
  assert.equal(lerBotao('https://wa.me/258841234567').rotulo, 'Falar no WhatsApp');
  assert.equal(lerBotao('https://x.co/').rotulo, 'Ver mais');
  assert.equal(lerBotao('lixo').rotulo, 'Ver mais');
});

test('botão do anúncio: a escolha vai no link e sai dele ao abrir', () => {
  const l = comBotao('https://x.co/produto/1', 'pedir');
  assert.deepEqual(lerBotao(l), { url: 'https://x.co/produto/1', escolha: 'pedir', rotulo: 'Pedir orçamento' });
  assert.equal(comBotao('https://x.co/p#tamanhos', 'comprar'), 'https://x.co/p#tamanhos');
  assert.equal(comBotao('https://x.co', 'toString'), 'https://x.co');
  assert.equal(lerBotao('https://x.co#botao=constructor').rotulo, 'Ver mais');
});
