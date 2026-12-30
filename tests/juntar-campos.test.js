//   node --test tests/juntar-campos.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'juntar-campos.js'), 'utf8').replace(/^export /gm, '');
const ctx = {}; vm.createContext(ctx); vm.runInContext(`${src}\nthis.f = juntarCampos;`, ctx);

test('campos preenchidos vão no fim, vazios ficam de fora', () => {
  assert.strictEqual(ctx.f(' Atender ao balcão. ', [['Experiência', '1 ano'], ['Escolaridade', '  '], ['Competências', undefined]]), 'Atender ao balcão.\n\nExperiência: 1 ano');
  assert.strictEqual(ctx.f('Só a descrição', []), 'Só a descrição');
});
