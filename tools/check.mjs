// Verificação estática sem dependências: imports, exports, rotas e fronteira servidor/cliente.
// Corre: node tools/check.mjs   (sai com código 1 se houver erros)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const walk = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.next', 'tools', 'public'].includes(f.name)) continue; const p = path.join(d, f.name); f.isDirectory() ? walk(p, out) : /\.(jsx?|mjs)$/.test(f.name) && out.push(p); } return out; };
const files = [...walk(path.join(ROOT, 'app')), ...walk(path.join(ROOT, 'components')), ...walk(path.join(ROOT, 'lib'))];
const rel = (p) => path.relative(ROOT, p);
const erros = [], avisos = [];
const lerr = (f, m) => erros.push(`${rel(f)}: ${m}`);

const src = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const resolve = (from, spec) => {
  let base = spec.startsWith('@/') ? path.join(ROOT, spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(from), spec) : null;
  if (!base) return undefined; // pacote externo
  for (const c of [base, base + '.js', base + '.jsx', base + '.json', path.join(base, 'index.js'), path.join(base, 'index.jsx')]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  return null;
};
const exportsDe = (f) => {
  const s = src[f] ?? (f.endsWith('.json') ? '' : fs.readFileSync(f, 'utf8'));
  const ex = new Set(); let def = /export\s+default\b/.test(s);
  for (const m of s.matchAll(/export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z0-9_$]+)/g)) ex.add(m[1]);
  for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) m[1].split(',').forEach((x) => { const n = x.trim().split(/\s+as\s+/).pop(); if (n === 'default') def = true; else if (n) ex.add(n); });
  return { ex, def };
};

// 1) Imports resolvem e os nomes importados existem
const grafo = {};
for (const f of files) {
  grafo[f] = [];
  for (const m of src[f].matchAll(/import\s+(?:([A-Za-z0-9_$]+)\s*,?\s*)?(?:\{([^}]*)\}\s*)?(?:\*\s+as\s+[A-Za-z0-9_$]+\s*)?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g)) {
    const spec = m[3] || m[4]; const t = resolve(f, spec);
    if (t === undefined) continue;
    if (t === null) { lerr(f, `import não resolve: ${spec}`); continue; }
    grafo[f].push(t);
    if (/\.(css|json)$/.test(t)) continue;
    const { ex, def } = exportsDe(t);
    if (m[1] && !def) lerr(f, `${spec} não tem export default`);
    if (m[2]) m[2].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((n) => { if (!ex.has(n)) lerr(f, `${spec} não exporta "${n}"`); });
  }
}

// 2) Fronteira servidor/cliente
const cliente = (f) => /^\s*(['"])use client\1/.test(src[f]);
const entradas = files.filter((f) => /[\\/]app[\\/].*(page|layout|not-found|error|loading|sitemap)\.jsx?$/.test(f) || f.endsWith('sitemap.js'));
const servidor = new Set(); const pilha = entradas.filter((f) => !cliente(f));
while (pilha.length) { const f = pilha.pop(); if (servidor.has(f)) continue; servidor.add(f); for (const t of grafo[f] || []) if (src[t] && !cliente(t)) pilha.push(t); }
for (const f of servidor) {
  const s = src[f];
  if (/\buse(State|Effect|Ref|Memo|Callback|Reducer|Context|LayoutEffect)\s*\(/.test(s)) lerr(f, 'usa hooks de React num componente de servidor (falta "use client")');
  if (/\buse(Router|Pathname|SearchParams|Params)\s*\(/.test(s)) lerr(f, 'usa hooks de next/navigation num componente de servidor');
  if (/\son(Click|Change|Submit|Input|Load|Error|KeyDown)\s*=/.test(s)) lerr(f, 'tem handlers (onClick…) num componente de servidor');
  if (!/lib[\\/](api|legal)\.js$/.test(f) && /\bwindow\.|\bdocument\.|\blocalStorage\b/.test(s.replace(/typeof window[^;]*/g, ''))) avisos.push(`${rel(f)}: usa window/document/localStorage num ficheiro de servidor (confirma que está protegido)`);
}
for (const f of files) if (cliente(f) && /export\s+(const|async function|function)\s+(metadata|generateMetadata|revalidate)\b/.test(src[f])) lerr(f, 'ficheiro cliente a exportar metadata/revalidate (não é permitido)');
for (const f of files) if (/useSearchParams\s*\(/.test(src[f]) && !/Suspense/.test(src[f])) { const usado = files.filter((g) => (grafo[g] || []).includes(f)); if (!usado.every((g) => /Suspense/.test(src[g]))) avisos.push(`${rel(f)}: useSearchParams sem <Suspense> em quem o usa (o build pode falhar em páginas estáticas)`); }

// 3) Rotas e ligações internas
const rotas = [];
for (const f of files) { const m = rel(f).replace(/\\/g, '/').match(/^app\/(.*)\/?page\.jsx?$/); if (m) rotas.push('/' + m[1].replace(/\/$/, '')); }
if (files.some((f) => rel(f).replace(/\\/g, '/') === 'app/page.jsx')) rotas.push('/');
const estaticos = fs.readdirSync(path.join(ROOT, 'public')).filter((x) => x.endsWith('.html')).map((x) => '/' + x);
const cfg = fs.readFileSync(path.join(ROOT, 'next.config.js'), 'utf8');
const redir = [...cfg.matchAll(/'(\/[a-z0-9-]+\.html)'/g)].map((m) => m[1]);
const casa = (h) => { const p = h.split(/[?#]/)[0].replace(/\/$/, '') || '/'; if (estaticos.includes(p) || redir.includes(p)) return true; return rotas.some((r) => new RegExp('^' + r.replace(/\[[^\]]+\]/g, '[^/]+') + '$').test(p)); };
for (const f of files) {
  for (const m of src[f].matchAll(/(?:href|push|replace)\s*[=(]\s*\{?\s*(['"`])(\/[^'"`]*)\1/g)) {
    const h = m[2].replace(/\$\{[^}]*\}/g, 'x');
    if (/^\/(icons|images|js|css|_next|api|upload)\b/.test(h) || /\.(png|jpg|svg|json|txt|xml|js|css)$/.test(h)) continue;
    if (!casa(h)) lerr(f, `ligação para rota inexistente: ${m[2]}`);
  }
}

// 4) next.config: redirects apontam para rotas reais
try {
  const r = await (await import(path.join(ROOT, 'next.config.js'))).default.redirects();
  for (const x of r) { const d = x.destination.split('?')[0]; if (!/^\//.test(d)) continue; if (!casa(d.replace(/:[a-z]+/g, 'x'))) lerr(path.join(ROOT, 'next.config.js'), `redirect ${x.source} → ${x.destination} (destino inexistente)`); }
  console.log(`redirects: ${r.length}`);
} catch (e) { lerr(path.join(ROOT, 'next.config.js'), 'não carrega: ' + e.message); }


// 5) Contrato com a API: cada request('MÉTODO', '/caminho') tem de existir em lib/endpoints.json (extraído do vanilla)
{
  const ep = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib/endpoints.json'), 'utf8'));
  const norm = (p) => '/' + p.split('?')[0].split('/').filter(Boolean).map((x) => (x.startsWith(':') || x.startsWith('{') || /\$\{/.test(x) ? ':p' : x)).join('/');
  const conhecidos = new Set(ep.map((e) => `${String(e[2]).toUpperCase()} ${norm(e[3])}`));
  const caminhos = new Set(ep.map((e) => norm(e[3])));
  let n = 0;
  for (const f of files) for (const m of src[f].matchAll(/request\(\s*(['"`])([A-Z]+)\1\s*,\s*(['"`])(\/[^'"`]*)\3/g)) {
    n++;
    const k = `${m[2]} ${norm(m[4])}`;
    if (conhecidos.has(k) || /^\/(feed\/REEL|auth\/\$\{)/.test(m[4])) continue; // /feed/<TIPO>/… e /auth/<via> são montados com template no vanilla
    if (caminhos.has(norm(m[4]))) lerr(f, `método diferente do vanilla em ${m[2]} ${m[4]}`);
    else avisos.push(`${rel(f)}: endpoint não existe no vanilla: ${m[2]} ${m[4]}`);
  }
  console.log(`chamadas à API verificadas: ${n}`);
}

// 6) Preparação para o Cloudflare Workers (OpenNext): evita o erro "pages-manifest.json ENOENT"
{
  const cfg2 = fs.readFileSync(path.join(ROOT, 'next.config.js'), 'utf8');
  if (/output\s*:\s*['"]export['"]/.test(cfg2)) lerr(path.join(ROOT, 'next.config.js'), 'output: "export" não funciona com SSR nem com o OpenNext (gera "pages-manifest.json ENOENT"). Remove-o.');
  if (/runtime\s*=\s*['"]edge['"]/.test(files.map((f) => src[f]).join('\n'))) lerr(ROOT, 'runtime "edge" não é suportado pelo OpenNext no Cloudflare; usa o runtime Node por omissão.');
  for (const f of ['wrangler.jsonc', 'open-next.config.ts']) if (!fs.existsSync(path.join(ROOT, f))) lerr(path.join(ROOT, f), 'em falta (o Cloudflare tentaria configurar sozinho e pode falhar)');
  if (!fs.existsSync(path.join(ROOT, '.env.production'))) avisos.push('.env.production em falta: as NEXT_PUBLIC_* têm de estar definidas no build do Cloudflare');
  const nv = String(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).dependencies?.next || '').replace(/[^\d.]/g, '').split('.').map(Number);
  if (nv[0] === 15 && nv[1] < 5) lerr(path.join(ROOT, 'package.json'), `next ${nv.join('.')} tem vulnerabilidade conhecida (CVE-2025-66478); usa ^15.5.0 ou superior`);
}

console.log(`ficheiros: ${files.length} · rotas: ${rotas.length} · cópias vanilla: ${estaticos.length}`);
avisos.forEach((a) => console.log('AVISO', a));
erros.forEach((e) => console.log('ERRO ', e));
// Sintaxe de todos os ficheiros (se o esbuild existir): um parêntese a mais já não passa despercebido.
try {
  const { createRequire } = await import('node:module');
  let esb = null; for (const c of [ROOT, '/opt/npm-tools']) { try { esb = createRequire(path.join(c, 'x.js'))('esbuild'); break; } catch {} }
  if (esb) { let n = 0; for (const f of files) { if (!/\.(jsx?|mjs)$/.test(f)) continue; try { esb.transformSync(fs.readFileSync(f, 'utf8'), { loader: 'jsx', jsx: 'automatic', sourcefile: f }); n++; } catch (e) { lerr(f, 'erro de sintaxe: ' + String(e.errors?.[0]?.text || e.message).split('\n')[0] + (e.errors?.[0]?.location ? ` (linha ${e.errors[0].location.line})` : '')); } } console.log(`sintaxe verificada em ${n} ficheiros`); }
  else avisos.push('esbuild não encontrado: sintaxe não verificada');
} catch {}
console.log(erros.length ? `\n${erros.length} erro(s)` : '\nOK: sem erros estáticos');
process.exit(erros.length ? 1 : 0);
