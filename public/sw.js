/* Sokofy (Next) — service worker da PWA. Pequeno de propósito:
   - navegação: rede primeiro; sem rede, mostra /offline.html
   - ficheiros estáticos (/_next/static, /icons, /images): cache primeiro
   - nunca toca em pedidos que não sejam GET nem em chamadas à API (outro domínio) */
const VERSAO = 'sokofy-next-v2';
const PAGINAS = 'sokofy-paginas-v2'; // últimas páginas públicas visitadas, para abrir sem rede
const PRIVADAS = /^\/(entrar|registar|recuperar|verificar-email|carteira|checkout|carrinho|encomendas|conversas|admin|perfil|definicoes|notificacoes|meus-produtos|meu-bazar|dashboard|favoritos|wallet|finance|premium)/;
const ESTATICOS = [/^\/_next\/static\//, /^\/icons\//, /^\/images\//];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(['/offline.html'])) ); });
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); }); // a atualização só entra quando o utilizador aceita
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && k !== PAGINAS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  if (r.mode === 'navigate') {
    const publica = !PRIVADAS.test(u.pathname);
    e.respondWith(fetch(r).then((res) => { if (publica && res.ok) { const c = res.clone(); caches.open(PAGINAS).then((ca) => ca.put(r, c)); } return res; })
      .catch(() => (publica ? caches.match(r) : null).then((hit) => hit || caches.match('/offline.html'))));
    return;
  }
  if (ESTATICOS.some((re) => re.test(u.pathname))) {
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => { if (res.ok) { const c = res.clone(); caches.open(VERSAO).then((ca) => ca.put(r, c)); } return res; })));
  }
});
