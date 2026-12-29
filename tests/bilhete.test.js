import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Sem o alias "@/" no Node: testa-se o código real das funções puras, extraído do ficheiro.
const src = fs.readFileSync(new URL('../lib/bilhete.js', import.meta.url), 'utf8');
const bloco = src.slice(src.indexOf('export const MODELOS'), src.indexOf('export function carregarImagem')) + src.slice(src.indexOf('export function quebrar'), src.indexOf('const W = 1080'));
const { limparDesenho, quebrar, PADRAO } = await import(`data:text/javascript,${encodeURIComponent(bloco)}`);

test('desenho do bilhete: só entram valores conhecidos', () => {
  assert.deepEqual(limparDesenho(null), PADRAO);
  const r = limparDesenho({ modelo: 'x', tema: 'toString', imagem: 'javascript:alert(1)', posicao: 500, mensagem: 'a'.repeat(200) });
  assert.equal(r.modelo, PADRAO.modelo); assert.equal(r.tema, PADRAO.tema); assert.equal(r.imagem, '');
  assert.equal(r.posicao, 100); assert.equal(r.mensagem.length, 80);
});

test('texto do bilhete: parte em linhas e corta com reticências', () => {
  const medir = (s) => s.length;
  assert.deepEqual(quebrar(medir, 'um dois três', 8, 3), ['um dois', 'três']);
  assert.deepEqual(quebrar(medir, 'um dois três quatro cinco', 8, 2), ['um dois', 'três…']);
  assert.ok(quebrar(medir, 'x'.repeat(30), 10, 5).every((l) => l.length <= 10));
});
