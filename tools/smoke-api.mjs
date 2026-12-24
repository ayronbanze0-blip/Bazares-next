// Teste contra o BACKEND REAL: confirma que as respostas têm a forma que o Next espera.
// Corre: npm run smoke:api         (só leitura pública)
//        TEST_EMAIL=... TEST_PASSWORD=... npm run smoke:api   (inclui rotas privadas; usa uma conta de TESTE)
// Só faz GET (e o POST /auth/login quando há credenciais). Não cria nem altera dados, nem mexe em dinheiro.
const BASE = (process.env.NEXT_PUBLIC_API_URL || 'https://bazare-s.onrender.com').replace(/\/$/, '') + '/api';
let token = '', ok = 0, mau = 0, aviso = 0;
const log = (t, m) => { console.log(`${t.padEnd(6)} ${m}`); };
async function get(p, { auth = false, tentativas = 3 } = {}) {
  for (let i = 0; i < tentativas; i++) {
    try {
      const r = await fetch(BASE + p, { headers: { 'Content-Type': 'application/json', ...(auth && token ? { Authorization: 'Bearer ' + token } : {}) }, signal: AbortSignal.timeout(45000) });
      const j = await r.json().catch(() => ({}));
      return { status: r.status, data: j?.data ?? j, raw: j };
    } catch (e) { if (i === tentativas - 1) return { status: 0, erro: e.message }; await new Promise((x) => setTimeout(x, 4000)); } // Render a acordar
  }
}
function esperar(nome, cond, detalhe = '') { if (cond) { ok++; log('OK', nome); } else { mau++; log('FALHA', `${nome} ${detalhe}`); } }
const arr = (x) => Array.isArray(x);

console.log(`API: ${BASE}\n`);
const saude = await get('/products?limit=2');
if (!saude.status) { console.log('Sem resposta do servidor:', saude.erro); process.exit(1); }

// --- Público ---
const prods = await get('/products?limit=12&sort=new');
esperar('GET /products → data.products[]', prods.status === 200 && arr(prods.data?.products), `(status ${prods.status})`);
const p = prods.data?.products?.[0];
if (p) {
  esperar('produto tem id, name, price numérico', !!p.id && !!p.name && Number.isFinite(Number(p.price)), JSON.stringify(Object.keys(p)));
  esperar('produto tem images[]', arr(p.images), '');
  esperar('produto tem slug (URLs bonitas)', !!p.slug) || 0;
  const um = await get(`/products/${encodeURIComponent(p.slug || p.id)}`);
  esperar('GET /products/:slugOuId → data.product', um.status === 200 && !!um.data?.product?.id, `(status ${um.status})`);
  const bz = um.data?.product?.bazar || p.bazar;
  esperar('produto traz bazar {name, slug|id}', !!(bz && (bz.slug || bz.id) && bz.name), '');
}
esperar('GET /products com paginação em data.meta.pages', Number(prods.data?.meta?.pages) >= 1, JSON.stringify(prods.data?.meta));
const ord = await get('/products?limit=4&sort=sales'); esperar('sort=sales aceite', ord.status === 200);
const rec = await get('/products?limit=4&sort=recommended'); esperar('sort=recommended aceite', rec.status === 200);
const bazs = await get('/bazars?limit=6');
esperar('GET /bazars → data.bazars[]', bazs.status === 200 && arr(bazs.data?.bazars));
const b = bazs.data?.bazars?.[0];
if (b) {
  const lj = await get(`/bazars/${encodeURIComponent(b.slug || b.id)}`);
  esperar('GET /bazars/:slugOuId → data.bazar', lj.status === 200 && !!lj.data?.bazar?.id, `(status ${lj.status})`);
  const uid = b.seller?.id || b.userId || b.ownerId || lj.data?.bazar?.seller?.id;
  if (uid) { const u = await get(`/users/${encodeURIComponent(uid)}`); esperar('GET /users/:id (perfil público)', u.status === 200 && !!(u.data?.user || u.data)?.id, `(status ${u.status})`); }
  else { aviso++; log('AVISO', 'bazar sem seller.id: não deu para testar /users/:id'); }
}
const rk = await get('/bazars/ranking'); esperar('GET /bazars/ranking → data.ranking[]', rk.status === 200 && arr(rk.data?.ranking), `(status ${rk.status})`);
const nf = await get('/products/id-que-nao-existe-123'); esperar('produto inexistente devolve 404 (não 500)', nf.status === 404, `(status ${nf.status})`);
const rl = await get('/reels?limit=3'); esperar('GET /reels → data.reels[]', rl.status === 200 && arr(rl.data?.reels), `(status ${rl.status})`);

// --- Privado (opcional) ---
const { TEST_EMAIL, TEST_PASSWORD } = process.env;
if (TEST_EMAIL && TEST_PASSWORD) {
  const r = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }) });
  const j = await r.json().catch(() => ({}));
  token = j?.data?.accessToken || '';
  esperar('POST /auth/login → accessToken + user', r.status === 200 && !!token && !!j?.data?.user?.id, `(status ${r.status})`);
  if (token) {
    const privados = [['/orders/mine?limit=3', 'orders'], ['/orders/received?limit=3', 'orders'], ['/wallet/me?limit=3', 'transactions'], ['/notifications?limit=3', 'notifications'], ['/friends', null], ['/bazars/me', null], ['/products/mine?limit=3', 'products'], ['/cart', null], ['/revendedor/me/referrals', null], ['/users/me/stats', null]];
    for (const [pth, chave] of privados) {
      const x = await get(pth, { auth: true });
      const bom = x.status === 200 && (!chave || arr(x.data?.[chave]));
      if (bom) { ok++; log('OK', `GET ${pth}${chave ? ` → ${chave}[]` : ''}`); }
      else if ([403, 404].includes(x.status)) { aviso++; log('AVISO', `GET ${pth} → ${x.status} (pode ser normal para esta conta/papel)`); }
      else { mau++; log('FALHA', `GET ${pth} (status ${x.status})`); }
    }
  }
} else { log('INFO', 'Rotas privadas não testadas (defina TEST_EMAIL e TEST_PASSWORD de uma conta de teste).'); }

console.log(`\n${ok} OK · ${aviso} avisos · ${mau} falhas`);
process.exit(mau ? 1 : 0);
