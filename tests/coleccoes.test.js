const test = require('node:test');
const assert = require('node:assert');
const carregar = () => import('../lib/coleccoes.js');
const a = { url: '/a', t: 'A' }, b = { url: '/b', t: 'B' };
const loja = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const servidor = () => {
  const dados = new Map();
  const request = async (m, _, { body, params } = {}) => {
    if (m === 'POST') dados.set(body.nome, body.itens);
    if (m === 'DELETE') dados.delete(params.nome);
    return { data: { items: [...dados].map(([nome, itens]) => ({ nome, itens })) } };
  };
  return { dados, request };
};
const ler = (l) => JSON.parse(l.getItem('bz_coleccoes_u'));
const mudar = (m, l, depois) => { const antes = l.getItem('bz_coleccoes_u') ? ler(l) : {}; l.setItem('bz_coleccoes_u', JSON.stringify(depois)); m.marcar('u', antes, depois, l); };

test('criar, juntar, retirar e apagar passam de um aparelho para o outro', async () => {
  const m = await carregar(), s = servidor(), um = loja(), dois = loja();
  mudar(m, um, { F: [a] }); await m.sincronizar('u', s.request, um);
  await m.sincronizar('u', s.request, dois);
  assert.deepEqual(ler(dois), { F: [a] });
  mudar(m, dois, { F: [b, a] }); await m.sincronizar('u', s.request, dois);
  await m.sincronizar('u', s.request, um);
  assert.deepEqual(ler(um), { F: [b, a] });
  mudar(m, um, { F: [b] }); await m.sincronizar('u', s.request, um);
  await m.sincronizar('u', s.request, dois);
  assert.deepEqual(ler(dois), { F: [b] });
  mudar(m, um, {}); await m.sincronizar('u', s.request, um);
  await m.sincronizar('u', s.request, dois);
  assert.deepEqual(ler(dois), {});
  assert.equal(s.dados.size, 0);
});

test('na primeira vez junta os dois lados', async () => {
  const { juntar } = await carregar();
  const r = juntar({ F: [a] }, { F: [b] });
  assert.deepEqual(r.coleccoes.F, [a, b]);
  assert.deepEqual(r.enviar, ['F']);
});

test('sem rede nada se perde e a mudança segue depois', async () => {
  const m = await carregar(), s = servidor(), um = loja();
  mudar(m, um, { F: [a] });
  assert.equal(await m.sincronizar('u', async () => { throw new Error('rede'); }, um), false);
  assert.deepEqual(ler(um), { F: [a] });
  await m.sincronizar('u', s.request, um);
  assert.deepEqual(s.dados.get('F'), [a]);
});
