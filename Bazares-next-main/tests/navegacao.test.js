// Guarda: as rotas são páginas. Um slot com interceção (.) na raiz transforma TODA a navegação em folhas empilhadas.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

test('nenhuma rota é intercetada para abrir em folha', () => {
  const app = path.join(__dirname, '..', 'app');
  const maus = fs.readdirSync(app, { recursive: true }).map(String).filter((f) => /(^|[\\/])(@|\(\.{1,3}\))/.test(f));
  assert.deepStrictEqual(maus, []);
});
