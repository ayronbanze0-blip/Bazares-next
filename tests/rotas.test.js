import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';

const ficheiros = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? ficheiros(join(d, f.name)) : [join(d, f.name)]));

test('todas as ligações internas fixas apontam para uma página, redireccionamento ou ficheiro', () => {
  const rotas = ficheiros('app').filter((f) => /[\\/]page\.jsx?$/.test(f)).map((f) => {
    const r = dirname(f).replace(/\\/g, '/').slice(3).replace(/\/?\([^)]*\)/g, '');
    return new RegExp('^/?' + r.replace(/^\//, '').replace(/\[\[?\.\.\.[^\]]+\]\]?/g, '.*').replace(/\[[^\]]+\]/g, '[^/]+') + '$');
  });
  const config = ['next.config.js', 'next.config.mjs'].filter(existsSync).map((f) => readFileSync(f, 'utf8')).join('');
  const mortas = [];
  for (const f of [...ficheiros('app'), ...ficheiros('components')].filter((x) => x.endsWith('.jsx'))) {
    for (const [, h] of readFileSync(f, 'utf8').matchAll(/href="(\/[^"#?]*)/g)) {
      const u = h.replace(/(.)\/$/, '$1');
      if (!rotas.some((r) => r.test(u)) && !config.includes(u) && !existsSync('public' + u)) mortas.push(`${f}: ${h}`);
    }
  }
  assert.deepEqual(mortas, []);
});
