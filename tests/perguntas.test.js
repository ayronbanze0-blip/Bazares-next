const { test } = require('node:test');
const assert = require('assert');
const carregar = () => import('data:text/javascript,' + encodeURIComponent(require('fs').readFileSync(require('path').join(__dirname, '../lib/perguntas.js'), 'utf8')));
test('perguntas mudam com a categoria e mantêm disponibilidade e preço', async () => {
  const { perguntasPara } = await carregar();
  assert.ok(perguntasPara('Calçados').includes('Que tamanhos tem?'));
  assert.ok(perguntasPara('Automóveis').includes('Os documentos estão em ordem?'));
  assert.ok(perguntasPara('Móveis').includes('Quais são as medidas?'));
  assert.ok(perguntasPara('Imóveis').includes('Quando posso visitar?'));
  assert.ok(perguntasPara('Electrodomésticos').includes('Quais são as medidas?'));
  assert.deepStrictEqual(perguntasPara(undefined).slice(0, 2), ['Ainda está disponível?', 'Qual é o último preço?']);
});
test('respostas só aparecem para perguntas reconhecidas', async () => {
  const { respostasPara } = await carregar();
  assert.strictEqual(respostasPara('Olá, ainda está disponível?').length, 2);
  assert.strictEqual(respostasPara('Bom dia').length, 0);
});
