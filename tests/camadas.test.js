// Componentes singulares portados do vanilla: avisos (toast), camadas/diálogos, máscaras, pesquisas recentes + guardas de identidade.
//   node --test tests/camadas.test.js
const { test } = require('node:test');
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const carregar = (f, exportados, extra = {}) => {
  const src = ler(f).replace(/^import .*$/gm, '').replace(/^export\s+(default\s+)?/gm, '');
  const ctx = { Math, Number, String, Object, Array, Promise, JSON, Date, setTimeout, clearTimeout, console, ...extra };
  vm.createContext(ctx); vm.runInContext(`${src}\nthis.X = { ${exportados} };`, ctx); return ctx.X;
};
const J = (x) => JSON.parse(JSON.stringify(x)); // vm cria outro realm: deepStrictEqual não compara arrays de realms diferentes
const pastas = ['app', 'components', 'lib'];
const todos = (d, o = []) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; e.isDirectory() ? todos(p, o) : /\.(jsx?|css)$/.test(e.name) && o.push(p); } return o; };
const ficheiros = pastas.flatMap((d) => todos(d));

// ── Avisos ──
const novosAvisos = () => carregar('lib/avisos.js', 'avisar, avisarProgresso, dispensar, subscrever, instantaneo', { window: {} });
test('avisos: mensagem repetida não empilha, ganha contador', () => {
  const A = novosAvisos(); A.avisar('Guardado', 'ok'); A.avisar('Guardado', 'ok'); A.avisar('Guardado', 'ok');
  const l = A.instantaneo(); assert.strictEqual(l.length, 1); assert.strictEqual(l[0].conta, 3);
});
test('avisos: no máximo 3 visíveis; o mais antigo sai', () => {
  const A = novosAvisos(); ['a', 'b', 'c', 'd', 'e'].forEach((t) => A.avisar(t));
  const vivos = A.instantaneo().filter((t) => t.saida == null); assert.strictEqual(vivos.length, 3);
  assert.deepStrictEqual(J(vivos.map((t) => t.texto)), ['c', 'd', 'e']);
});
test('avisos: success/error/warning viram ok/err/warn; tipo desconhecido vira info; vazio é ignorado', () => {
  const A = novosAvisos(); A.avisar('x1', 'success'); A.avisar('x2', 'error'); A.avisar('x3', 'warning'); A.avisar('   ', 'ok'); A.avisar('', 'ok');
  assert.deepStrictEqual(J(A.instantaneo().map((t) => t.tipo)), ['ok', 'err', 'warn']);
  const B = novosAvisos(); B.avisar('y', 'coisa'); assert.strictEqual(B.instantaneo()[0].tipo, 'info');
});
test('avisos: duração por tipo e tamanho; com acção fica pelo menos 6 s; valor explícito manda', () => {
  const A = novosAvisos(); A.avisar('ok curto', 'ok'); A.avisar('erro curto', 'err'); A.avisar('com acção', 'info', null, { acao: { rotulo: 'Anular' } });
  const [ok, err, ac] = A.instantaneo(); assert.ok(err.dur > ok.dur); assert.ok(ac.dur >= 6000);
  const B = novosAvisos(); B.avisar('fixo', 'ok', 1000); assert.strictEqual(B.instantaneo()[0].dur, 1000);
  const C = novosAvisos(); C.avisar('é um texto bastante comprido, para o tempo de leitura crescer um pouco mais do que o de um curto', 'ok'); C.avisar('curto', 'ok');
  assert.ok(C.instantaneo()[0].dur > C.instantaneo()[1].dur);
});
test('avisos: objecto com message é aceite (erros da API)', () => {
  const A = novosAvisos(); A.avisar({ message: 'Falhou o envio' }, 'err'); assert.strictEqual(A.instantaneo()[0].texto, 'Falhou o envio');
});
test('avisos: barra de progresso (mín. 2 %, máx. 100 %, done → ok, error → err)', () => {
  const A = novosAvisos(); const p = A.avisarProgresso('A enviar…');
  p.set(-5); assert.strictEqual(A.instantaneo()[0].progresso, 2); p.set(40, '40 %'); assert.strictEqual(A.instantaneo()[0].texto, '40 %');
  p.set(900); assert.strictEqual(A.instantaneo()[0].progresso, 100);
  p.done('Enviado'); assert.strictEqual(A.instantaneo()[0].tipo, 'ok');
  const q = A.avisarProgresso('x'); q.error('Falhou'); assert.strictEqual(A.instantaneo().find((t) => t.texto === 'Falhou').tipo, 'err');
});
test('avisos: subscrever notifica a cada mudança', () => {
  const A = novosAvisos(); let n = 0; const off = A.subscrever(() => n++); A.avisar('a'); A.avisar('b'); off(); A.avisar('c'); assert.strictEqual(n, 2);
});

// ── Camadas e diálogos ──
const novasCamadas = (win = {}) => carregar('lib/camadas.js', 'empilhar, retirar, eTopo, haCamadas, registarAnfitriao, confirmar, pedir, perguntar', { window: win, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } } });
test('camadas: só a de cima é "topo"; retirar devolve a anterior', () => {
  const C = novasCamadas(); C.empilhar('a'); C.empilhar('b'); assert.ok(C.eTopo('b') && !C.eTopo('a')); C.retirar('b'); assert.ok(C.eTopo('a')); C.retirar('a'); assert.ok(!C.haCamadas());
});
test('confirmar: sem anfitrião cai no diálogo do sistema (nunca fica pendurado)', async () => {
  let visto = ''; const C = novasCamadas({ confirm: (m) => { visto = m; return true; } });
  assert.strictEqual(await C.confirmar('Sair?'), true); assert.strictEqual(visto, 'Sair?');
});
test('confirmar: com anfitrião envia o pedido e resolve com o valor dado', async () => {
  let ev; const C = novasCamadas({ dispatchEvent: (e) => { ev = e; } }); C.registarAnfitriao();
  const p = C.confirmar('Guardar alterações?'); assert.strictEqual(ev.type, 'sokofy:dialogo'); assert.strictEqual(ev.detail.tipo, 'confirmar');
  ev.detail.resolver(true); assert.strictEqual(await p, true);
  const q = C.pedir('Motivo', { obrigatorio: true }); assert.strictEqual(ev.detail.tipo, 'pedir'); ev.detail.resolver(null); assert.strictEqual(await q, null);
});
test('confirmar: "perigo" deduzido da mensagem (apagar, remover, revogar, reembolso…) e substituível', () => {
  let ev; const C = novasCamadas({ dispatchEvent: (e) => { ev = e; } }); C.registarAnfitriao();
  const perigo = (m, o) => { C.confirmar(m, o); return ev.detail.opts.perigo; };
  for (const m of ['Apagar este comentário?', 'Remover esta foto?', 'Eliminar 3 produto(s)?', 'Revogar o código ABC?', 'Aprovar o REEMBOLSO ao comprador? Esta ação move dinheiro e não se desfaz.', 'Executar POST /x em PRODUÇÃO?']) assert.strictEqual(perigo(m), true, m);
  for (const m of ['Guardar alterações?', 'Conceder Premium a este utilizador?', 'Enviar esta mensagem a todos?']) assert.strictEqual(perigo(m), false, m);
  assert.strictEqual(perigo('Apagar?', { perigo: false }), false); assert.strictEqual(perigo('Guardar?', { perigo: true }), true);
});
test('perguntar é o mesmo que confirmar', () => { const C = novasCamadas(); assert.strictEqual(C.perguntar, C.confirmar); });

// ── Máscaras e pesquisas recentes ──
test('máscara de telefone moçambicano: +258 8X XXX XXXX, com ou sem +258 colado', () => {
  const M = carregar('lib/mascaras.js', 'mascaraTelefone, mascaraMoeda, soDigitos');
  assert.strictEqual(M.mascaraTelefone('84'), '+258 84'); assert.strictEqual(M.mascaraTelefone('846761897'), '+258 84 676 1897');
  assert.strictEqual(M.mascaraTelefone('+258 84 676 1897'), '+258 84 676 1897'); assert.strictEqual(M.mascaraTelefone('2588467618979999'), '+258 84 676 1897');
  assert.strictEqual(M.mascaraTelefone(''), ''); assert.strictEqual(M.mascaraTelefone('abc'), ''); assert.strictEqual(M.soDigitos('+258 84-6'), '258846');
  assert.strictEqual(M.mascaraMoeda('abc'), ''); assert.ok(/^1\D?500\D?000$/.test(M.mascaraMoeda('1500000')));
});
test('pesquisas recentes: sem repetidas (ignora maiúsculas), mais recente primeiro, máx. 8, tirar e limpar', () => {
  const mem = {}; const localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  const R = carregar('lib/pesquisas-recentes.js', 'lerRecentes, guardarRecente, tirarRecente, limparRecentes', { localStorage });
  ['a', 'b', 'c'].forEach(R.guardarRecente); R.guardarRecente('A'); assert.deepStrictEqual(J(R.lerRecentes()), ['A', 'c', 'b']);
  for (let i = 0; i < 12; i++) R.guardarRecente('t' + i); assert.strictEqual(R.lerRecentes().length, 8); assert.strictEqual(R.lerRecentes()[0], 't11');
  R.guardarRecente('   '); assert.strictEqual(R.lerRecentes().length, 8); R.tirarRecente('t11'); assert.ok(!R.lerRecentes().includes('t11'));
  mem.bz_recent_searches = '{lixo'; assert.deepStrictEqual(J(R.lerRecentes()), []); R.limparRecentes(); assert.deepStrictEqual(J(R.lerRecentes()), []);
});

// ── Guardas de identidade (ver IDENTIDADE-SOKOFY.md do vanilla) ──
test('guarda: nenhum confirm()/prompt() nativo fora de lib/camadas.js (o fallback sem anfitrião)', () => {
  const maus = ficheiros.filter((f) => /\.jsx?$/.test(f) && f !== 'lib/camadas.js' && /(^|[^\w.])(window\.)?(confirm|prompt)\(/.test(ler(f).replace(/inst\.prompt\(\)/g, '').replace(/\/\/.*$/gm, '')));
  assert.deepStrictEqual(maus, []);
});
test('guarda: sem as classes antigas nx-folha / nx-aviso (a folha e o toast são os do vanilla)', () => {
  assert.deepStrictEqual(ficheiros.filter((f) => /nx-folha|nx-aviso/.test(ler(f))), []);
});
test('guarda: o scroll só se bloqueia por lib/scroll-lock.js (nada de body.style.overflow à mão)', () => {
  const maus = ficheiros.filter((f) => /\.jsx?$/.test(f) && !/scroll-lock|BodyGuard/.test(f) && /body\.style\.overflow\s*=\s*['"`]hidden/.test(ler(f)));
  assert.deepStrictEqual(maus, []);
});
test('guarda: o layout monta Avisos, Dialogos e BodyGuard', () => {
  const l = ler('app/layout.jsx'); for (const c of ['<Avisos />', '<Dialogos />', '<BodyGuard />']) assert.ok(l.includes(c), c);
});
test('guarda: folhas, gavetas e diálogos flutuantes só nascem em Camada (classes .sheet-bd/.modal-bd/.drawer-bd)', () => {
  const maus = ficheiros.filter((f) => /\.jsx$/.test(f) && f !== 'components/ui/Camada.jsx' && f !== 'components/social/ReelAccoes.jsx' && /className="[^"]*\b(sheet-bd|modal-bd|drawer-bd)\b/.test(ler(f)));
  assert.deepStrictEqual(maus, [], 'estes ficheiros desenham o seu próprio fundo de diálogo: ' + maus.join(', '));
});
