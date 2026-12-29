# Migração Sokofy: vanilla → Next.js (por fases)

O `www` original **não foi tocado**. Esta pasta (`sokofy-next`) corre ao lado; se a migração falhar, continuas no vanilla.

| Fase | Conteúdo | Estado |
|---|---|---|
| 1 | Fundação: projecto, CSS original, cliente da API (361 endpoints), sessão, topbar inicial, SEO, 1.ª página SSR (produto), redirect de `/product.html?id=` | **feita** |
| 2 | Páginas públicas com SEO: categorias, produtos (filtros + paginação por URL), pesquisa, lojas, loja (bazar). Home só com pedido explícito | **feita** (hashtag e anúncios passam à fase 5: são feed social) |
| 3 | Conta: entrar/registar/verificar/recuperar, perfil, definições (login social fica pendente) | **feita** |
| 4 | Comércio: carrinho, checkout, encomendas, favoritos, carteira (só consulta), os meus produtos (lista e acções) | **feita** (novo produto e movimentos da carteira ficam para a 4b) |
| 5A | Notificações, hashtag, comunidades (lista e entrar), anúncios da loja (leitura), suporte e reembolsos | **feita** |
| 5B | Chat, reels, explorar, meu feed, comunidade, admin (12 páginas), PWA, push, Capacitor | **feita** (ver limites abaixo) |

## Correr
```
npm install
cp .env.example .env.local
npm run dev
```
Abre `/produto/<id de um produto real>`. O backend (Render) tem de aceitar a origem do Next em CORS.

## Notas
- `app/legacy.css` é o `style.css` original; as páginas portadas reutilizam as mesmas classes.
- Deploy: Next com SSR precisa de Node (Render) ou do adaptador para Cloudflare. Não serve como export estático.
- Ainda não migrados: `sw.js`, Firebase push, splash, Sentry, `mente.js`, `spa-router.js` (o Next tem router próprio).
- `/users/me` em `lib/session.jsx` é suposição: confirma o endpoint do perfil no backend.

## Fase 2 — rotas novas
`/categorias` · `/produtos?categoria=&q=&ordem=&min=&max=&pagina=` · `/pesquisa?q=` · `/lojas` · `/loja/<slug>`. Os links antigos (`product.html`, `bazar.html`, `bazars.html`, `category.html`, `products.html`, `search.html`) redireccionam (301) em `next.config.js`.
Cartão de produto: `components/ProductCard.jsx` (servidor, link real). Favoritos e menu ⋮ nos cartões entram na fase 4 (precisam de sessão).
Paginação por ligações em vez de scroll infinito, para o Google seguir cada página.
**Não testado com `next build`** (sem rede para instalar dependências): corre `npm install && npm run build` e diz-me o primeiro erro, se houver.

## Fase 3 — conta
Rotas: `/entrar` · `/registar` · `/recuperar` · `/verificar-email?email=` · `/perfil` · `/definicoes` · `/termos` · `/privacidade` (+ redirects 301 dos `.html` antigos).
- `lib/session.jsx` agora expõe `entrar`, `registar`, `sair`, `recarregar`; a sessão restaura-se com `/auth/me` (corrigido: antes estava `/users/me`, que era suposição). `caminhoSeguro()` aceita só `?next=` interno.
- `RequireAuth` protege páginas privadas e volta ao sítio de origem depois de entrar.
- Registo envia `role: 'SELLER'` (conta única) e entra automaticamente, como o vanilla.
- **Pendente:** login Google/Facebook/Apple (precisa dos SDKs e IDs de `js/config.js`); formato real de `GET /auth/sessions` é suposição (campos `device`/`userAgent`, `current`); `/reembolsos` e `/suporte` ainda não existem (ligados nos textos legais).

## Fase 4 — comércio
Rotas (todas privadas, `RequireAuth`): `/carrinho` · `/checkout?produto=&qtd=` ou `?item=<id do item>` · `/encomendas?vista=compras|vendas` · `/encomendas/<id>` · `/favoritos` · `/carteira` · `/meus-produtos`. Redirects 301 dos `.html` antigos.
- `lib/carrinho.jsx`: carrinho no servidor (mesmos endpoints do vanilla) + contador no topo. Botões "Comprar agora", "Adicionar ao carrinho" e favorito na página de produto (`components/AddToCart.jsx`).
- Checkout: moradas guardadas, zonas de entrega por vendedor, cupão, total por `/checkout/quote`, `paymentMode: 'SEGURA'`. O botão fica bloqueado depois do 1.º envio e, se a resposta for incerta (rede/5xx), confirma em `/orders/mine` antes de deixar repetir (evita encomendas duplicadas).
- Encomendas: vendas e compras, filtros por estado, transições por papel (`lib/encomendas.js`, espelha a máquina de estados do backend), histórico por `/orders/:id/timeline`.
- **Regra do projecto respeitada:** o vanilla ainda lista "Pagamento na entrega" como 1.ª opção em `PAY_OPTIONS` e diz "ou na entrega" no carrinho; no Next saiu (só M-Pesa, e-Mola, Mkesh e transferência, dentro da aplicação). Convém corrigir o mesmo no vanilla.
- **Pendente (4b):** novo produto/editar (upload e editor de fotos), carteira com depósito/levantamento/transferência/PIN (dinheiro: precisa de revisão própria), avaliações, disputas e recibo. Os formatos de `/wallet/summary`, `/wallet/me` e de itens de `/orders` seguem o vanilla, mas não foram testados com dados reais.

## Fase 5A — social leve
Rotas: `/notificacoes` (privada) · `/hashtag/<tag>` · `/comunidades` · `/anuncios` (privada, leitura) · `/suporte` · `/reembolsos` (+ redirects 301).
- `lib/notificacoes.js` converte os `link` antigos (`order-detail.html?id=…`) para rotas do Next; páginas ainda não migradas (chat, finanças, pessoa) ficam sem link em vez de darem 404.
- Hashtag e comunidades só leem; reagir, comentar, publicar e gerir comunidades ficam para a 5B (precisam do feed completo).
- **5B (por fazer):** chat, reels e novos reels, explorar, comunidade (feed/membros), meu feed, anúncio individual, painéis admin, service worker/PWA, push (Firebase), Sentry, `mente.js`.

## Fase 5B — social, admin, PWA, push, app
Rotas novas: `/conversas` · `/conversas/<id>` · `/conversas/com/<userId>` · `/reels` · `/explorar` · `/meu-feed` · `/comunidades/<slug>` · `/admin` (+ `utilizadores`, `produtos`, `encomendas`, `denuncias`, `disputas`, `suporte`, `cupoes`, `banners`, `funcionalidades`, `difusao`, `logs`). Redirects dos `.html` antigos incluídos.
- **Chat:** por polling (4 s com a página visível), com `clientMessageId` para não duplicar. Sem sockets, sem presença e sem respostas rápidas/sugestão de resposta (premium) nesta versão.
- **Reels:** feed vertical com autoplay ao entrar no ecrã; sem gostos, comentários nem editor de vídeo (`newreels`).
- **Admin:** exige `role === 'ADMIN'`; listas genéricas em `lib/admin-cfg.js` (acções com confirmação). **Não migrado de propósito:** `admin-wallet`, `admin-finance`, `admin-premium`, `admin-api`, `admin-monitoring`, `admin-reports` (dinheiro, chaves e monitorização: ficam no vanilla até serem revistos). Respostas de `/admin/*` seguem os nomes do vanilla; sem teste com dados reais.
- **PWA:** `public/sw.js` (rede primeiro; offline em `/offline.html`; cache só de estáticos; só em produção), `manifest.json` com `start_url: '/'`.
- **Push:** `components/PwaPush.jsx` + `public/firebase-messaging-sw.js`. A permissão só é pedida por botão em `/definicoes`. Copia as variáveis de `.env.example` (`NEXT_PUBLIC_FIREBASE_*`) para o `.env.local` e para o painel do alojamento. Precisa de `npm install` (dependência `firebase`).
- **Sentry e `mente.js`:** não portados. Sentry precisa do teu DSN (`npx @sentry/wizard -i nextjs`); `mente.js` foi substituído por `lib/encomendas.js` (estados) e pelos componentes novos.
- **Ainda no vanilla:** criar/editar anúncio, novo reel/vídeo, novo produto, criar comunidade (`nova-comunidade`), histórias, amigos, carteira com movimentos de dinheiro, login social.

## APK (Capacitor)
O Next com SSR não se exporta para estático. A app Android abre o site publicado: edita `capacitor.config.json` (`server.url` = domínio do Next) e corre `npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap add android && npx cap sync`. O push nativo da APK continua a usar o plugin que já tens no projecto Android do vanilla.

## Fase 6 — o que estava pendente
Novas rotas (privadas): `/novo-produto` · `/meus-produtos/<id>/editar` · `/anuncios/novo` · `/comunidades/nova` · `/amigos`.
- **Produto:** criar e editar em multipart (`POST /products`, `PUT /products/:id`), fotos comprimidas no telemóvel (`lib/imagem.js`), remover foto gravada (`DELETE /products/images/:id`), confirmação com stock a 0 e bloqueio contra envio duplo.
- **Anúncio:** texto e fotos. Ficam no vanilla: enquete, fundo colorido e produto ligado ao anúncio.
- **Comunidade:** criar com capa, privacidade e aprovação.
- **Amigos:** lista, pedidos (aceitar/recusar), sugestões e remover.
- **Login Google:** `components/auth/GoogleBotao.jsx` (`POST /auth/google` com `idToken`); precisa de `NEXT_PUBLIC_GOOGLE_CLIENT_ID` e do domínio do Next autorizado na consola do Google. Facebook e Apple continuam no vanilla.
- **Continua no vanilla de propósito:** histórias, editor de vídeo/novo reel, carteira com depósito/levantamento/transferência/PIN, e admin de carteira, finanças, premium, API e monitorização (dinheiro e chaves: precisam de revisão tua antes de migrar).

## Fase 7 — o que faltava
Novas rotas: `/` (Home real, SSR: recomendados, mais vendidos, novidades, lojas em destaque, categorias, pesquisa e atalhos da conta) · `/pessoa/<id ou username>` (perfil público, publicações, amizade e mensagem) · `/ranking` · `/carteira/historico` (só consulta, com "carregar mais") · `/convites` (referidos) · `/comparar?ids=a,b,c` · `/dashboard` (painel do vendedor) · `/menu` (substitui `menu.html`/`mais.html`; o topo ganhou o botão de menu).
- `app/sitemap.js` gera o `sitemap.xml` (páginas fixas, categorias, lojas e até 500 produtos); `robots.txt` bloqueia as rotas privadas novas.
- Redirects 301 novos: `home.html`, `index.html`, `ranking.html`, `referrals.html`, `wallet-history.html`, `comparar.html`, `dashboard.html`, `menu.html`, `mais.html`, `pessoa.html?id=`.
- Sintaxe de todos os ficheiros validada com esbuild. **Ainda sem `next build`** (sem rede aqui): corre `npm install && npm run build` e envia-me o 1.º erro, se houver.
- Respostas de `/users/:id`, `/friends/status/:id`, `/bazars/ranking`, `/users/me/stats` e `/revendedor/me/referrals` seguem os nomes do vanilla, mas não foram testadas com dados reais; os componentes aceitam variações de campos.

### Continua no vanilla (de propósito)
- **Dinheiro e chaves:** depósito/levantamento/transferência/PIN da carteira, `admin-wallet`, `admin-finance`, `admin-premium`, `admin-api`, `admin-monitoring`, `admin-reports`, `finance`, `premium` (pagamento).
- **Conteúdo que exige o editor do vanilla:** `historia` (histórias), `newreels` (editor de vídeo), `my-bazar` (gestão completa da loja), `anuncio` (editar anúncio, enquete, fundo colorido), `rascunhos`, `kit-vendedor`, `seller-guidelines`, `lista`, login Facebook/Apple, landing `index.html` antiga.
- Para desligar o vanilla de vez, estas páginas têm de passar primeiro. Sugestão para a próxima ronda: `my-bazar` (maior impacto para vendedores), depois `seller-guidelines` e `kit-vendedor` (conteúdo estático).

## Fase 8 — híbrido (o que não arrisca)
**Decisão:** dinheiro e chaves **não se migram**; ficam no vanilla, servidos pelo próprio Next a partir de `public/` (mesmo domínio, por isso a sessão `bazares_rt` em `localStorage` é partilhada).
- **Cópias do vanilla em `public/`** (sem alterar, excepto o ponto abaixo): `wallet`, `admin-wallet`, `admin-finance`, `admin-premium`, `admin-api`, `admin-monitoring`, `admin-reports`, `finance`, `premium` (dinheiro e chaves) e `anuncio` (editor completo com enquete), `historia`, `newreels` (editor de vídeo), `rascunhos`, `kit-vendedor`, `lista`. Mais as pastas `js/` e `css/` do vanilla.
- **Única alteração nas cópias:** `BazaresRouter.register([...])` ficou `register([])`. Sem isto, o router SPA do vanilla faria `fetch()` a páginas que no Next são outras rotas e injectaria o HTML do Next dentro da página vanilla. Navegação nessas páginas é agora por carregamento normal.
- **Ligações:** `/carteira` → botão "Depositar / Levantar / Transferir" (`/wallet.html`); `/admin` → secção "Dinheiro e chaves"; `/menu` → Histórias, Rascunhos, Kit do vendedor, Lista de compras, Premium, Finanças. Removidos os redirects de `wallet.html` e `newreels.html`.
- **`next.config.js`:** cabeçalhos de cache longo para `/js/*` e `/css/*` (como o `_headers` do vanilla).
- **Atenção:** `public/js/config.js` regista `/sw.js` (o do Next) nas páginas vanilla; é o mesmo service worker, sem conflito. Se mudares o domínio da API, muda-o em `lib/api.js` (`NEXT_PUBLIC_API_URL`) **e** em `public/js/config.js` (`BAZARES_API_BASE`).

### Portado agora (sem dinheiro)
- `/meu-bazar`: criar e editar a loja (nome, categoria, descrição, localização, telefone) e trocar foto e capa. Não inclui o gráfico de vendas, a promoção da loja nem o rascunho local.
- `/anuncios/<id>/editar`: texto e fotos. Se o anúncio tiver enquete, fundo ou produto ligado, abre o editor completo (`/anuncio.html?edit=`) para não os apagar.
- `/regras-vendedor` (SSR, com redirects de `seller-guidelines.html` e `my-bazar.html`).

### Ainda em falta (deliberadamente)
Facebook/Apple login, chat com sockets, gostos e comentários nos reels, avaliações e disputas das encomendas, e tudo o que mexe em dinheiro (ver acima).

## Fase 9 — social e conta
- **Reels:** gosto e comentários (`components/social/ReelAccoes.jsx`). Gosto: `POST /feed/REEL/:id/react` com `value` 1 (ligar) ou 0 (desligar), optimista e com reposição se falhar. Comentários: `GET/POST /feed/REEL/:id/comments` (`{ text }`). Sem sessão, mostra "Entre para participar". Não inclui respostas a comentários, gostos em comentários nem a lista de quem reagiu.
- **Avaliações:** na encomenda, o comprador vê "Avaliar a compra" quando o estado é ENTREGUE: estrelas, comentário e recomendo/não recomendo, por produto (`POST /reviews` com `orderId`, `productId`, `rating`, `comment`, `recommend`). Um envio por produto; se o backend responder 409, mostra "Já avaliou este produto".
- **Login Facebook:** `components/auth/FacebookBotao.jsx` (SDK do Facebook, `POST /auth/facebook` com `accessToken`), em `/entrar` e `/registar`. Precisa de `NEXT_PUBLIC_FACEBOOK_APP_ID` (já no `.env.example`) e do domínio do Next autorizado na consola do Facebook. `lib/session.jsx` ganhou `entrarSocial(via, body)`; o Apple fica pronto quando houver Service ID (hoje `APPLE_CLIENT_ID` está vazio no vanilla).
- **Verificar:** o valor de `value` para desligar o gosto e o campo de erro 409 das avaliações seguem o que o vanilla faz; confirma com dados reais.

### O que continua em falta
- Disputas das encomendas (podem mover dinheiro/reembolsos), chat com sockets e presença, Sentry (precisa do teu DSN), Apple login (precisa de Service ID).
- Tudo o que mexe em dinheiro e chaves fica no vanilla (ver Fase 8).

## Fase 10 — pronto para testes
- `npm test` (também corre sozinho em `prebuild`): `tools/check.mjs` (estática) e `tools/smoke-render.mjs` (62 páginas, com e sem sessão, API em baixo e 404). `npm run smoke:api` valida o backend real. Ver `TESTES.md`.
- `app/error.jsx` e `app/loading.jsx` (backend em baixo ou a acordar no Render já não dá ecrã de erro do Next). Cabeçalhos `X-Content-Type-Options`, `Referrer-Policy` e `Permissions-Policy` em todas as rotas; CSP fica de fora de propósito (partia o Google, Facebook e Firebase).
- `package.json`: `esbuild` como devDependency (só para os testes) e `engines.node >= 18.18`.

## Fase 11 — Cloudflare (OpenNext)
- Motivo: o build do doi falhou com `ENOENT .../standalone/.next/server/pages-manifest.json` porque o projecto usava `output: 'export'` (estático) e o `wrangler deploy` sem configuração tentou migrá-lo para OpenNext, que precisa de build com servidor.
- Sokofy usa SSR, por isso vai para Workers via OpenNext. Adicionados: `wrangler.jsonc`, `open-next.config.ts`, `.env.production` (as `NEXT_PUBLIC_*` são embutidas no build, não lidas em runtime), scripts `preview`/`deploy`, devDependencies `@opennextjs/cloudflare` e `wrangler`.
- `next` passou a `^15.5.0` (o 15.1.6 está marcado como vulnerável, CVE-2025-66478); `react`/`react-dom` a `^19.1.0`.
- `npm run check` falha se houver `output: 'export'`, runtime edge, ficheiros do Cloudflare em falta ou Next vulnerável.
- Não testado aqui (sem rede): corre `npx opennextjs-cloudflare build` localmente antes do primeiro deploy.

## Fase 12 — base e social (blocos 1 e 2 do roteiro)
Ver `docs/ARQUITETURA.md`. **Sintaxe de todos os ficheiros validada com esbuild; `npm run check` OK; `smoke-render` 62 páginas (logado e anónimo), 0 falhas. Sem `next build` (sem rede aqui).**
- **Base:** `ErrorBoundary` + `global-error.jsx`; `lib/log.js` (logs estruturados); renovação automática do token; GET sem duplicados e cache curta opcional (`ttl`); `useRequest`; `lib/validar.js` (RegisterForm e Campo já usam); skeletons e `loading.jsx` em 11 rotas; `tokens.css` e transição entre páginas; lazy loading nos avatares; WebP opcional no envio.
- **Gostos:** `BotaoGosto` (REEL, ANNOUNCEMENT, PRODUCT) com lista de quem gostou (`Reactores`). Reels e anúncios usam-no.
- **Comentários:** `Comentarios` com respostas (`parentId`), gostos em comentários, "ver mais respostas" e apagar os próprios. Reels e anúncios usam-no (carregado a pedido).
- **Chat:** Socket.IO (mensagens, "a escrever…", leitura, presença) com recurso ao polling; estado ✓ / ✓✓ azul (lida); envio de fotos; bloquear/desbloquear e denunciar (também no perfil de pessoa). Lista de conversas com ponto de online.
- **Notificações:** polling de 30 s (ou evento por WebSocket).
- **Backend:** já tinha Socket.IO, denúncias de USER, bloqueios, rate limiting, auditoria e upload de foto no chat; nada foi alterado nele. Só é preciso ter o domínio do Next em `FRONTEND_URL`.
- **Dependência nova:** `socket.io-client` (corre `npm install`).
- **Fica de fora:** vídeo no chat (o backend só aceita imagem), mensagem "entregue" separada de "lida" (não há `deliveredAt`), recomendações/feed personalizado, histórias integradas, Sentry (precisa do DSN).

## Fase 13 — marketplace, feed, histórias, PWA, SEO
`npm run check` OK · `smoke-render` 63 páginas (logado e anónimo), 0 falhas · sintaxe JSX validada. **Sem `next build`** (sem rede aqui).
- **Pesquisa:** sugestões automáticas (`/search/suggestions`) na home, `/pesquisa` e `/produtos` (`components/marketplace/PesquisaSugestoes.jsx`, teclado e leitores de ecrã; sem JS o formulário GET funciona na mesma).
- **Filtros avançados** em `/produtos`: só com stock, avaliação mínima, lojas verificadas, localização (+ preço e ordem que já existiam). **Backend alterado** (`productController.list`: `inStock`, `minRating`, `verified`, `location`; aditivo, valores inválidos são ignorados). Páginas filtradas passam a `noindex`.
- **Produto:** aviso "Restam N", esgotado, avaliações com "Compra verificada" (o backend só deixa avaliar com encomenda entregue), produtos relacionados e mais da mesma loja, botão Comparar.
- **Comparador:** barra fixa (até 4 produtos, guardados no aparelho) → `/comparar`; destaca o mais barato e a melhor nota.
- **Feed personalizado:** `/feed` (Para ti / Seguindo / Amigos) sobre `GET /feed?scope=` (o algoritmo de afinidade já estava no backend), scroll infinito por cursor, gostos e comentários.
- **Histórias:** barra na home e no `/feed`, visualizador com progresso, pausa, vídeo, marcar como vista, responder (`/stories`).
- **PWA:** botão Instalar, aviso "Nova versão disponível" (o SW já não se atualiza sozinho a meio de uma sessão), banner offline/online (as leituras recarregam ao recuperar a ligação), últimas páginas públicas abrem sem rede (privadas nunca ficam em cache).
- **SEO:** canónico do produto passou a usar o slug (igual ao sitemap), OG/Twitter completos, JSON-LD com `aggregateRating`, disponibilidade real, vendedor e `BreadcrumbList`; `/feed` e `/explorar` no sitemap.

### Continua por fazer (de propósito ou por depender de ti)
- **Sistema financeiro (secção 7):** não migrado. Fica no vanilla de `public/` até testares todas as transações no backend (a tua regra). Recibos, reconciliação e disputas são lógica de dinheiro.
- **Sentry:** precisa do teu DSN e de `@sentry/nextjs` (sem rede aqui).
- **Vídeo no chat** (backend só aceita imagem) e **"entregue" separado de "lido"** (falta `deliveredAt` no schema).
- **AVIF no envio** (os browsers não codificam); a entrega já é AVIF/WebP via `f_auto`.
- **Open Graph como imagem gerada**, painel de vendedor com relatórios exportáveis e analytics novos: não feitos; exigem decisão tua de produto.

## Fase 14 — sistema financeiro no Next
`npm run check` OK · `smoke-render` 68 páginas, 0 falhas · sintaxe JSX validada. **Nada disto foi testado contra o backend real nem com dinheiro**: ver a lista em `TESTES.md` (secção "Dinheiro") antes de abrir ao público.
- **Carteira (`/carteira`)**: carregar (STK push com espera e cancelamento, ou comprovativo manual), levantar (taxas à vista, confirmação, PIN), enviar, pedir/pagar/recusar/cancelar pedidos de dinheiro, PIN (definir, mudar, repor com palavra-passe), listas de depósitos e levantamentos com cancelar, recibo por movimento (copiar/partilhar/cancelar levantamento pendente), extrato CSV. `components/financeiro/`.
- **Regras de segurança nas operações**: `idempotencyKey` por tentativa (só muda se o utilizador mudar os dados; repetir o mesmo envio não duplica), botão bloqueado enquanto decorre, confirmação explícita antes de levantar/enviar/pagar, PIN só dígitos e nunca guardado, o servidor valida PIN, limites e saldo (o front só avisa).
- **Encomendas**: recibo, abrir disputa (comprador), cancelar disputa, responder (vendedor) em `/encomendas/<id>`.
- **Vendedor**: `/financas` (contribuição pendente, pagar com carteira ou STK, enviar comprovativo, histórico). **Premium**: `/premium` (estado, subscrever por STK com vigilância do estado, cancelar pedido, resgatar código).
- **Admin**: `/admin/carteiras` (resumo, reconciliação do ledger, remover PIN, aprovar/rejeitar depósitos, pagar/rejeitar levantamentos, comissões), `/admin/financas` (confirmar pagamento, taxa por loja, transações), `/admin/premium` (conceder/revogar, gerar e revogar códigos, subscrições). Aprovar/pagar pedem confirmação; rejeitar exige motivo.
- **Removidos de `public/`** (substituídos, com redirect 301): `wallet`, `finance`, `premium`, `admin-wallet`, `admin-finance`, `admin-premium`.
- **Continuam no vanilla (chaves/monitorização, sem dinheiro a mover):** `admin-api`, `admin-monitoring`, `admin-reports`.
- **Sentry sem pacote:** `lib/sentry.js` envia erros pela API de envelopes quando `NEXT_PUBLIC_SENTRY_DSN` está definido.
- **Ainda não feito:** vídeo no chat e "entregue" separado de "lido" (precisam de alterações no backend e no schema), login Apple (precisa de Service ID), AVIF no envio (browsers não codificam), e a configuração `BAZARES_DEPOSIT_NUMBERS` (`public/js/config.js`) continua vazia: preenche os números M-Pesa/e-Mola para o depósito manual.

- **Disputas (admin):** `/admin/disputas` passa a permitir reembolsar ou rejeitar (justificação obrigatória, confirmação antes de mover dinheiro).
- **Monitorização e relatórios (admin):** `/admin/monitorizacao` (erros do cliente, chamadas falhadas/lentas, rotas afetadas, ocorrências, CSV, atualiza de minuto a minuto) e `/admin/relatorios` (top vendedores, produtos, categorias). Removidos `admin-monitoring.html` e `admin-reports.html` (redirect 301).

## Fase 15 — landing, home com sessão, barra inferior e tipografia
- `/` mostra a **landing do vanilla** (hero, divisor capulana, Mercado/Rede social, categorias, produtos recentes, vantagens) ao visitante e a **home da conta** (carteira, histórias, atalhos, listas) a quem tem sessão. A landing continua no HTML do servidor (SEO); `HomeSwitch` troca no cliente. Se há refresh token guardado, a landing fica escondida até a sessão ser confirmada (`data-sessao` em `layout.jsx`).
- `components/BottomNav.jsx`: Início · Explorar · Criar · Chat · Perfil, só com sessão e só em ecrãs pequenos (o `style.css` já a esconde em ecrãs largos). Escondida em reels, conversa aberta, checkout, entrar/registar, admin e formulários de criação. Reel e História abrem as páginas estáticas de `public/` (`newreels.html`, `historia.html`).
- Tipografia: Sora, Inter e Instrument Sans (só o preço riscado) via `next/font` (servidas do próprio domínio). Variáveis `--f-display`, `--f-strong`, `--f-body`, `--f-alt` redefinidas em `app/home.css`. Números tabulares nos preços e no saldo.
- Brilho: luz azul + toque laranja atrás do hero, relevo nos botões principais, elevação dos cartões de produto na home (só com rato). Tudo em `app/home.css`, escopado a `.nx-home` / `.nx-landing`.
- `app/hero-landing.css` copiado de `public/css/` (antes só a `index.html` o carregava). `components/Icone.jsx`: ícones SVG do vanilla.
- **Não testado com `next build`** (sem rede): corre `npm install && npm run build` e diz-me o primeiro erro. Confirma no telemóvel: hero em ecrã pequeno, barra inferior sobre o botão de comparar, e se `/wallet/summary` devolve `balance`.
- Correcções apanhadas na pré-visualização: `app/home-page.css` traz os estilos da home que viviam no `<style>` de `home.html` (`.hp-*`, `.qg`, `.q`) e a paleta `--hid-*` de `home-identity.css`; `.p-img img` fica com `opacity:1` (o vanilla acrescentava `.loaded` por JS, no Next as fotos dos cartões ficavam invisíveis em todas as páginas).

## Fase 15 — migração da Ronda 208C (em curso)
Base: o zip da fase 15 (com o que só existia na 14 reposto: admin monitorização, relatórios e disputas). Plano: `docs/FASE15-PLANO.md`. Regra: migrar só o que falta, sem duplicar nem recriar.

### Lote 1 (feito) — sem dinheiro, sem endpoints novos
- **`/lista`** (Lista de compras): React, guardada no aparelho com a mesma chave do vanilla (`bz_shoplist:<id>`), por isso as listas antigas abrem. Adicionar, marcar, editar quantidade/preço/nota, apagar, limpar comprados, partilhar, procurar no marketplace (`/pesquisa?q=`). Novo: botão **Adicionar à lista de compras** na página de produto.
- **`/rascunhos`**: junta os 4 tipos (produtos, posts, histórias, reels), mesmas chaves do vanilla (`bz_np_drafts`, `bz_ann_drafts`, `bz_hs_drafts`, `bz_nr_drafts`). Continuar e eliminar. **Produto:** `/novo-produto` ganhou **Guardar rascunho** e retoma por `?draft=` (só texto: as fotos não ficam no rascunho). Post, história e reel continuam a abrir nos editores vanilla até estes migrarem.
- **`/kit-vendedor`**: cartão, publicação, história e capa com QR da loja, desenhados no telemóvel. `lib/qr.js` (QR local, porta de `qr-local.js`, saída igual à original nos testes) e `lib/kit-marca.js` (porta de `brand-kit.js`).
- Removidos de `public/` (redirect 301): `lista.html`, `rascunhos.html`, `kit-vendedor.html`. Menu e `robots.txt` actualizados.
- Verificação: `npm run check` OK; `smoke-render` 73 páginas (logado e anónimo), 0 falhas; lógica de lista e rascunhos testada em Node (12 casos); QR comparado com o original (5 textos + limite).
- **Não testado:** `next build`, cliques no telemóvel, partilha de imagem no Android/Capacitor (`navigator.share` com ficheiros), desenho do canvas (só sintaxe).

### Lote 2 (feito) — editor de posts
- **`/anuncios/novo` e `/anuncios/<id>/editar`** usam o mesmo `components/forms/AnuncioEditor.jsx`: etiquetas rápidas (máx. 2, com personalizada), texto com `@menções` (`TextoComMencoes`, `GET /users/search/mentions`), gerar texto com IA (`POST /ai/generate-caption`), até 20 fotos, **fundo colorido** (8, só sem fotos nem sondagem), **sondagem** (2–4 opções, múltipla, duração; só ao criar), hashtags (máx. 10), **produto associado**, pré-visualização, **rascunho** (`bz_ann_drafts`, `?draft=`) e publicar/guardar. Mesmo formato de texto do backend (`[Etiqueta · …]\ncorpo\n\n#tag`), validado por testes.
- **Feed e anúncios mostram agora** fundo colorido, etiquetas, hashtags e sondagem com voto (`POST /polls/:id/vote`; resultados só depois de votar ou quando termina): `components/social/ConteudoPost.jsx` + `Sondagem.jsx`, usados em `/feed` e `/anuncios`. Antes o Next ignorava estes campos e mostrava o texto com os `[...]` crus.
- Removidos: `public/anuncio.html`, `AnuncioForm.jsx`, `AnuncioEditar.jsx` (sem duas implementações). `/anuncio.html` redireciona (`?edit=` → editar, `?draft=` → novo com rascunho).
- Verificação: `npm run check` OK; `smoke-render` 73 páginas, 0 falhas; 11 testes (parse/compor do texto, fundos, render de fundo e sondagem antes/depois de votar/terminada).
- **Não testado:** `next build`, publicar/editar contra o backend real, voto numa sondagem real, menções e IA no telemóvel. **Fica por fazer:** editar a foto antes de publicar (editor de imagens) e as menções nos comentários.

### Lote 3 (feito) — editor de imagens e editor de histórias
- **`EditorImagem`** (`components/criacao/`, lógica em `lib/edicao-imagem.js`): porta de `image-editor.js`. Cortar (proporções, arrastar, zoom), rodar, espelhar, 8 filtros com intensidade, brilho/contraste/cor, desfazer/refazer, "Original" (premido), Repor. Tudo em canvas no aparelho; exporta JPEG (máx. 1600 px). Aceita ficheiro novo ou URL de foto já publicada.
- **`ImagensCampo`** ganhou o botão Editar em cada foto nova (posts e produtos). Em posts também nas fotos já gravadas (`editarExistentes`: a antiga sai ao guardar, via `keepImageIds`). No produto só nas novas, porque lá a remoção apaga logo no servidor.
- **`/historias/nova` e `/historias/<id>/editar`** (`HistoriaEditor`): fotos (até 20, uma por slide), só texto (8 fundos, desenhado em canvas 1080×1920), legenda com IA, posição, hashtags, modelos, produto, rascunho (`bz_hs_drafts`, mesmas chaves) e editar a foto de cada slide. Se um slide falha a meio, os já publicados saem da lista para a nova tentativa não os repetir.
- **Visualizador de histórias:** o dono vê Editar e Eliminar.
- **Vídeo:** feito no lote 4. `/historia.html` e `/historia-video.html` redirecionam (301) para o Next.
- **Teste em browser real:** `npm run test:browser` (Playwright + Chromium, API simulada): 51 verificações (cortes, rotação, filtros, desfazer, upload por FormData, falha parcial, rascunhos, edição). `npm run check` OK; `smoke-render` 75 páginas, 0 falhas.
- **Não testado:** `next build`, backend real, câmera e partilha no Android/Capacitor, telemóvel físico.
- **Por migrar:** Meu Bazar completo (bloqueado: falta o original), login Apple (bloqueado: Service ID), `admin-api`.

### Lote 4 (feito) — editor de vídeo e editor de reels
- **`EditorVideo`** (`components/criacao/`, lógica em `lib/edicao-video.js`): porta de `video-editor.js` (1711 linhas). Corte com pegas e tira de miniaturas, formato (9:16, 1:1, 4:5, 16:9), rodar, velocidade 0.5–2×, 6 filtros com intensidade, brilho/contraste/cor, texto (cor, fundo, contorno), autocolantes, música (biblioteca pessoal ou ficheiro novo, início e volume), capa, zonas tapadas pela app (reels/histórias), rascunho automático por vídeo (`bz_ve_drafts`, 7 dias, últimos 5).
- **Envio:** recorta no telemóvel (captureStream + MediaRecorder) para só subir o troço escolhido; se o browser não suportar, sobe o ficheiro bruto. POST `/media/video/process` + polling de `/media/video/process/:jobId` (6 min, 16 falhas de rede seguidas). Job `FAILED`: mostra o erro do servidor e "Tentar novamente" reenvia sem recortar de novo.
- **`lib/api.js`**: `request` aceita `timeout` e `tries` (por omissão 20 s e 3, como antes); o vídeo usa 3 min e 1 tentativa.
- **`/reels/novo` e `/reels/<id>/editar`** (`ReelEditor`): vídeo (até 60 s/60 MB) ou carrossel de até 20 fotos com editor de imagem, capa própria, legenda com IA, produto, hashtags, comentários, rascunho (`bz_nr_drafts`) e edição (`keepImageIds`).
- **Histórias de vídeo** (30 s/40 MB) usam o mesmo `EditorVideo`.
- **Apagados:** `public/newreels.html`, `public/historia-video.html`, `public/js/video-editor.js`, `public/js/image-editor.js`. `/newreels.html` redireciona (301), incluindo `?edit=` e `?draft=`.
- **Diferenças face ao vanilla:** o texto novo escreve-se num campo do painel (antes era um `prompt()`); a mensagem de estado aparece no cabeçalho em vez de toast.
- **Teste em browser:** `npm run test:browser` passou a 87 verificações (inclui recorte real de um webm gerado com ffmpeg, polling, falha de job, rascunho e publicação de reel/história com vídeo).
- **Não testado:** MP4/H.264 e MOV de telemóvel (o Chromium de teste só gera WebM), `captureStream` no Safari/WebView Android, vídeos longos, backend real (FFmpeg), música enviada pelo telemóvel.

### Lote 5 (feito) — fila de ações, cache offline e analytics
- **`lib/fila-acoes.js`** (porta de `action-queue.js`): gosto e favorito marcados sem rede ficam guardados e são reenviados ao voltar a rede ou à página. Antes, no Next, um gosto sem rede era revertido e perdia-se. Melhorias face ao vanilla: cada ação guarda o utilizador e só sai para ele; favorito (toggle no servidor) cancela-se se for marcado e desmarcado offline; ações com mais de 7 dias são descartadas. Mesma chave `bz_action_queue_v1`. Sem Background Sync com a aba fechada (o token só vive em memória), igual ao vanilla.
- **`lib/cache-offline.js`** (porta de `offline-store.js`): `request('GET', …, { offline: true })` guarda a última resposta boa em IndexedDB e, sem rede, devolve-a com `fromCache` e avisa. Ligado ao feed (1.ª página), notificações e favoritos. As chaves levam o utilizador, e terminar sessão apaga a cache e a fila.
- **Avisos** (`lib/avisos.js` + `<Avisos />`): o Next não tinha toast; o banner offline mostra agora quantas ações estão por enviar.
- **`lib/analytics.js`**: mesmo vocabulário (8 eventos) e envelope; envio em lote para `POST /analytics/events`. **Decisões de privacidade que tomei por ti** (mudam-se no topo do ficheiro): ligado por omissão com interruptor em Definições; respeita Do Not Track e Global Privacy Control; envia só o caminho (sem query nem `#`, que podem levar tokens); referrer só origem+caminho; pesquisa truncada a 60 letras. Ligado a: page_view, product_viewed, product_published, checkout_started, order_created, search_performed. `funnel_step` e `feature_used` existem mas ninguém os chama ainda.
- **`tools/check.mjs`** passou a verificar a sintaxe de todos os ficheiros (um parêntese a mais no checkout só foi apanhado pelo smoke).
- **Testes:** `npm run test:browser` = 87 (criação) + 27 (offline/analytics) verificações em Chromium. Cobrem gosto offline→online, favorito que se anula, ações de outra conta/velhas/422/rede, cache por utilizador e limpeza ao sair, e o envelope, a privacidade e os erros 500/422 do analytics.
- **Não testado:** `next build`, backend real (o `/analytics/events` pode exigir autenticação; sem ela os eventos ficam na fila até 300), Safari/iOS e WebView Android.
- **Bloqueado:** **Meu Bazar completo** — o `my-bazar.html` original nunca veio em nenhum zip.

### Lote 6 (feito) — fim do vanilla em `public/`
- **`/admin/api`** (`components/admin/AdminApi.jsx`): porta de `admin-api.html`. Catálogo dos 361 endpoints (de `lib/endpoints.json`) com procura, filtro por grupo, parâmetros de caminho, query/corpo em JSON e execução. Só ADMIN; qualquer método que não seja GET pede confirmação ("em PRODUÇÃO"); botão bloqueado enquanto corre; downloads por `descarregar`. `/admin-api.html` redireciona (301). Entrou na navegação do admin; a secção "Dinheiro e chaves" saiu (já não há nada híbrido).
- **Apagados:** `public/admin-api.html`, `public/js/` (30 ficheiros) e `public/css/` (as cópias vanilla; o Next usa `app/*.css`). Nada em `app/`, `components/` ou `lib/` os carregava; só serviam `admin-api.html`. Cabeçalhos de cache de `/js` e `/css` removidos do `next.config.js`. Em `public/` ficam só `sw.js`, `firebase-messaging-sw.js`, `offline.html`, `manifest.json`, `robots.txt`, ícones e imagens.
- **Números de depósito manual:** `window.BAZARES_DEPOSIT_NUMBERS` vivia em `js/config.js` e no Next nunca chegava a existir. Agora vêm de `NEXT_PUBLIC_DEPOSIT_MPESA` e `NEXT_PUBLIC_DEPOSIT_EMOLA` (`.env.example`). **Preenche-os** (e no painel do alojamento) ou o passo manual não mostra para onde enviar.
- **Verificação:** `npm run check` OK; `smoke-render` 78 páginas (logado e anónimo), 0 falhas.
- **Não testado:** `next build`, `/admin/api` contra o backend real, telemóvel.
- **Continua bloqueado (não é vanilla em `public/`, falta material):** Meu Bazar completo (falta o `my-bazar.html` original: gráfico de vendas, promoção da loja, identidade visual, configurações comerciais) e login Apple (falta Service ID).

### Lote 7 (feito) — o que faltava face ao APK ronda 208c (`Sokofy-APK-ronda208c.zip`)
Comparado com o `www` do APK (69 páginas; scripts idênticos ao lote 5): todas as páginas já tinham rota; faltava funcionalidade dentro delas.
- **Meu Bazar completo** (`components/forms/MeuBazar.jsx`, original `my-bazar.html`): painel (medalha e progresso, produtos/encomendas/vendas do mês, gráfico de 30 dias, seguidores, respostas, mensagens por ler, nota, produto mais visto, últimas avaliações, objectivos, esgotados, nível da loja), assistente "Criar Bazar" em 3 passos com rascunho local (`bz_bazar_draft`), edição com mapa e pin arrastável (`lib/mapa.js`: MapLibre + OpenFreeMap + Nominatim), banner promocional Premium, trocar foto/capa, link, WhatsApp e QR local (descarregar/imprimir). CSS em `app/meu-bazar.css`.
- **`/mais` e `/mais/<secção>`** (`lib/mais-cfg.js` + `components/mais/Mais.jsx`, original `features.js`): motor declarativo com moradas, prestações, suporte, comprar de novo, ofertas, guardados, notificações, denúncias, verificação, exportar dados, **cupões, promoções, venda em prestações, zonas de entrega, avaliações recebidas (responder), estatísticas por produto, painel da loja** e, para ADMIN, prestações, analytics e convites de revendedor. Ficam de fora de propósito: dinheiro (depósitos/levantamentos/ajuste de carteira) e comandos.
- **Os meus produtos** (`MeusProdutosView.jsx`): filtros, cartões com preço riscado e dica da Mente, menu por produto (stock, esgotado/disponível, promoção, destaque 24 h Premium, ocultar), promoção validada pela Mente com sugestões -10/-20/-30/-50 %, selecção em massa, eliminar com "Anular" (6 s).
- **Mente v3.1** (`lib/mente.js`, original `js/mente.js`, mesmo código com embrulho ES; `tests/mente.test.js` com os 17 testes originais): ligada a Os meus produtos, início ("O que fazer agora", `components/mente/OQueFazer.jsx`), loja do dono ("Loja X% completa"), produto (selo de confiança do vendedor), chat (aviso de burla só em mensagens recebidas) e pesquisa ("A mostrar resultados para…" com erros de escrita e sinónimos). `lib/mente-rotas.js` traduz os destinos da Mente (`order-detail.html`…) para rotas do Next.
- **Chat:** fixar (até 3), silenciar, arquivar e marcar como não lida na lista (`lib/chat-prefs.js`, mesmas chaves do vanilla); filtros Todas/Por ler/Grupos/Arquivadas; por mensagem: responder (citação `↪`), copiar e apagar só para mim.
- **Encomenda:** recibo (itens, desconto, entrega, total, pagamento) com plano de prestações e imprimir.
- **Testes:** `npm run test:mente` (17), `tools/browser-mais.mjs` em Chromium real (58 verificações: Meu Bazar, Mais, Os meus produtos, início, completude, chat, recibo; entra em `npm run test:browser`), check e smoke-render (80 páginas, 0 falhas).
- **Ainda sem equivalente:** encaminhar mensagem, `Mente.recomendar` e `interesses` (ordenação de recomendados no telemóvel), `Mente.checkout`/`erros`/`risco.levantamento`, `Mente.rede`, `native-bridge` (o zip do APK só traz `www`, sem o projecto Android).

### Lote 8 (feito) — Mente no dinheiro e no checkout, recomendações, chat e guardas
- **Checkout:** a Mente avisa ANTES de enviar (stock, produto indisponível, telefone, cupão) e corrige a quantidade quando dá; se o servidor falha com resultado incerto (rede, 5xx), verifica em `/orders/mine` se a encomenda afinal foi criada antes de repetir, por isso não há encomendas duplicadas.
- **Dinheiro:** aviso de risco ao confirmar um levantamento (valor alto face ao saldo, vários no dia, conta nova) e na encomenda do vendedor (valor considerável). Só avisam, nunca bloqueiam.
- **Recomendações:** a Mente aprende no telemóvel o que a pessoa vê e pesquisa (`Mente.interesses`, só `localStorage`) e reordena "Recomendados" no início (`components/mente/Recomendados.jsx`), sem repetir lojas e com espaço para vendedores novos.
- **Rede lenta / poupança de dados** (`Mente.rede`): faixa "Ligação lenta", imagens mais leves (`cld` em `q_auto:eco`) e vídeos só a pedido; aplica-se depois da hidratação, sem diferenças entre servidor e cliente.
- **Chat:** encaminhar mensagem para outra conversa.
- **Guardas** (`tests/*.test.js`, `npm run test:guardas`): layout (sem `fr` solto, sem tira com `overflow-x` e `justify-content:center`), identidade (azul `#00B4FF`, laranja `#FFA101`, Sora e Inter, `html{overflow-x:clip}`, nome Sokofy, sem emojis em JSX) e limites de fotos (20). O guarda de emojis apanhou três emojis reais (`👍`, `👎`, `📷`), já trocados por ícones SVG.
- **Testes de browser:** `tools/browser-mais.mjs` passa 62/62 (acrescenta checkout e encaminhar).
- **Não portado, de propósito:** `checkout-submit.test.js` e `reel-fotos.test.js` do vanilla (testam HTML que já não existe) e o modo de pagamento com carteira no checkout (o Next usa "compra segura").

### Por migrar (ver `docs/FASE15-PLANO.md`)
Só o que depende de coisas que não estão nos zips: login Apple (Service ID) e o projecto Android/Capacitor (`native-bridge`). Falta também correr `next build` e testar contra o backend real.

## Fase 15 · Lote 9 (comparação com o código da Ronda 208C)
Auditoria por endpoints e scripts (não só pelos .md). Feito:
- **Compra segura (escrow)** — `lib/escrow.js` + `CompraSegura.jsx` + `LeitorQr.jsx`: aceitar/recusar, pagar com PIN (chave de idempotência), código de entrega com QR (só após confirmar que conferiu o produto), libertar por QR ou 6 dígitos, disputa e cancelamento. Integrado em `EncomendaView`, `EncomendasView` (badge por fase) e `AccoesEncomenda`. Testes: `tests/escrow.test.js`.
- `POST /products/:id/viewed` (1×/produto/sessão), `POST /bazars/:id/whatsapp-click` (botão WhatsApp, só Premium com telefone e nunca para o dono).
- Preferências de notificações (`/notifications/preferences`), foto e capa do perfil (`FotosPerfil`), onboarding (`/users/me/onboarding`).
- Amigos: resumo, pesquisa, caixa recebidos/enviados, amigos em comum; corrigido o formato `items` e o id da amizade (`friendshipId`).
- Histórias: quem viu (`/stories/:id/viewers`). Favoritos: separador de publicações guardadas (`/feed/saved`).
- Premium: descrição com IA e preço sugerido no formulário de produto; chat: sugerir resposta, respostas rápidas e BazarBot.
- Admin: estado da ZumboPay (`/wallet/admin/gateway/validate`).
- Lote 9b: reordenar fotos do produto (`images/reorder`, só sem fotos novas) e melhorar foto Premium (`enhance-photo`); pesquisa inteligente (`/search/smart`, opção "ia=1", ignora os outros filtros); categorias em alta (`categories-overview`) e destaques (`products/featured`) no Explorar; `content-visibility` nos cartões do feed (substitui o virtual-feed); barra de progresso no formulário de produto (substitui o form-kit).
Por fazer: `splash` (animação de abertura, 72 KB, decisão de design), `native-*` (precisa do projecto Android), `page-life` (dispensável com o router do Next), `next build` real e teste em telemóvel do QR e do pagamento.


## Fase 15 · Lote 10 (os 21 endpoints que o vanilla usava e o Next não)
Fonte: `endpoints-sokofy.md` (lote 9) cruzado com o código do vanilla (Ronda 208C). Cada rota foi ligada ao ecrã onde o vanilla a usava.
- **Config e comandos do backend** (`lib/app-config.js` + `components/AppInit.jsx`, original `core.js`): `GET /app/config` esconde Reels, Comunidades e Premium no menu e na folha "+" quando o backend os desliga (sem config, tudo visível); `GET /app/bootstrap` (só com sessão) traz os eventos que mandam recarregar; comandos `app:command` do servidor (`invalidate`, `toast`, `navigate`, `refresh`, `maintenance`, `logout`) com o mesmo anti-loop do vanilla; refresh suave só quando é seguro (não a escrever, sem modal, nunca em chat/checkout/editores, máx. 1×/15 s); `GET /health` a cada 45 s (8 s offline) decide o aviso "Sem ligação". `lib/realtime.js` passou a traduzir `app:command` e os eventos do manifesto.
- **Loja** (`SocialLoja.jsx`): seguir (`POST /bazars/:id/follow`, optimista com reposição), lista de seguidores, recomendar/não recomendar vendedor (`POST /users/:id/thumb`).
- **Pessoa:** seguidores (`GET /users/:id/followers`); `GET /users/:id/view` serve de foto por id na lista (`lib/foto-utilizador.js`).
- **Comunidades** (`GestaoComunidade.jsx` + `Comunidade.jsx`): membros com procura, funções ADMIN/MODERADOR/MEMBRO, remover, pedidos de entrada (listar, aprovar, recusar) e fixar/desafixar publicação. Regras do vanilla: ADMIN gere todos menos o dono; MODERADOR só remove membros simples.
- **Explorar:** banners do admin (`/banners`, impressão 1×/sessão, clique).
- **Partilha** (`PartilharFeed.jsx`): partilhar no feed (`/feed/:tipo/:id/share`) e fora (folha nativa ou copiar ligação); números de `/engagement` na página do produto; botão nos Reels.
- **Premium:** analytics avançado (`/premium/analytics`: vendas 30 dias, receita, cliques WhatsApp, top produtos, CSV).
- **Admin:** enviar mensagem a um utilizador (`AdminLista` ganhou acções com campo de texto) e ajustar a contribuição pendente de uma loja (`adjust-fee`, com confirmação). `PATCH /admin/bazars/:id/fee-rate` continua equivalente a `/finance/admin/:id/fee-rate`.
- **Não migrado, de propósito:** `POST /views` — o vanilla nunca a chama (só aparece no catálogo e numa lista de exclusão do router); o "Falta" do `.md` é um falso positivo. Não inventei o corpo do pedido.
- **Não portado:** `Backend.navigation()` (menu vindo do servidor): o Next tem o menu próprio; o manifesto é lido mas a navegação não é substituída.
- **Testes:** `tests/app-config.test.js` (23): visibilidade por funcionalidade, `preencher`, `/health` e uma verificação de que as 20 chamadas estão no código. `npm run check` OK, `test:guardas` 61/61, smoke 80 páginas (logado e anónimo), 0 falhas.
- **Não testado:** `next build`, backend real (corpo de `/banners` e `follow-status` lidos de forma tolerante, não confirmados), `app:command` e eventos do manifesto com um servidor a emitir, telemóvel.


## Fase 15 · Lote 11 (componentes singulares do vanilla → mesma identidade)
Antes: o CSS já era idêntico (`legacy.css` = `style.css` do vanilla), mas o Next desenhava a sua própria folha (`.nx-folha`), o seu próprio aviso (`.nx-aviso`, escuro, em baixo) e usava 36 `confirm()` nativos do sistema. Agora tudo isso usa as classes e o comportamento do vanilla.
- **`components/ui/Camada.jsx`** (porta de `Bazares.Modal`/`Dialog`/`Drawer`/`Sheet`, `app.js`): `sheet` (sobe do fundo, puxador arrastável, cabeçalho fixo, corpo que rola, rodapé opcional), `peek` (abre a ~42 % e expande), `drawer-left/right`, `dialog`, `alert`. Esc fecha só a camada de cima, Tab preso, foco devolvido ao fechar, scroll bloqueado, fecha ao mudar de rota. Exporta também `Gaveta`, `FolhaPeek`, `Dialogo`.
- **`lib/camadas.js` + `components/ui/Dialogos.jsx`** (porta de `confirmDialog`/`promptDialog`): `confirmar(msg, opts)` / `perguntar` → `Promise<boolean>`; `pedir(msg, opts)` → `Promise<string|null>`. Resolvem em qualquer saída (botão, toque fora, Esc). Empilham por cima de uma folha. O "perigo" (botão vermelho) deduz-se da mensagem (apagar, remover, revogar, reembolso, PRODUÇÃO…) e pode ser forçado com `{ perigo }`. Sem o anfitrião montado, voltam ao diálogo do sistema.
- **`lib/avisos.js` + `components/Avisos.jsx`** (porta de `toast()` e `ProgressToast`): visual `.toast`/`#toast-root` do vanilla (topo, ícone em chip, fechar). Mensagem repetida ganha `×2`, máx. 3 visíveis, duração por tipo e tamanho, pausa ao tocar/pairar, deslizar para dispensar, botão de acção (`avisar(t, tipo, null, { acao: { rotulo, aoClicar } })`) e `avisarProgresso()` com barra. A mensagem é texto (o vanilla deixava `<b>`/`<i>`).
- **`lib/scroll-lock.js`** (porta de `Bazares.ScrollLock`) e **`components/ui/BodyGuard.jsx`** (porta de `Bazares.BodyGuard`): contador partilhado; o guarda cura o body preso ao navegar/voltar do fundo e regista em `window.__bzWide` o elemento que alarga a página. `Historias`, `EditorVideo` e `EditorImagem` deixaram de mexer em `body.style.overflow`.
- **Folhas migradas para `Camada`:** `Folha` (22 ecrãs de dinheiro, etc.), comentários, reacções, partilha, bloquear/denunciar, lista de pessoas, menus de conversa e de mensagem, encaminhar, criar (`+`), recibo, monitorização do admin, e as três `Folha` locais (Meus produtos, Mais, Meu Bazar). `Resultado` usa SVG em vez de `✓`/`✕`.
- **`components/ui/SelectFolha.jsx`** (porta de `enhanceSelect`): o `<select>` continua real; o toque abre a lista `.sheet-list`. Aplicado aos 19 selects controlados (o `<select>` do servidor em `/produtos` fica nativo: é um formulário GET sem estado).
- **Novos, para usar onde fizer falta:** `Passos` e `Progresso` (`Stepper`/`Progress`), `FiltrosActivos` (`FilterChips`), `lib/mascaras.js` (`InputMask`: telefone +258, moeda). **Já ligado:** pesquisas recentes (`lib/pesquisas-recentes.js`, chave `bz_recent_searches` como no vanilla) na caixa de pesquisa.
- **CSS removido:** `.nx-folha*`, `.nx-avisos`, `.nx-aviso*`, `@keyframes nx-sobe`.
- **Testes:** `tests/camadas.test.js` (20): avisos (repetida, máx. 3, tipos, duração, progresso), camadas e diálogos (pilha, fallback, perigo), máscaras, pesquisas recentes e guardas (sem `confirm()` nativo, sem `.nx-folha`/`.nx-aviso`, scroll só por `scroll-lock`, layout monta os três anfitriões, fundos de diálogo só em `Camada`). `test:guardas` 80/80; `npm run check` OK. Selectores de `tools/browser-*.mjs` actualizados (`.nx-aviso` → `.toast`, `.nx-folha` → `.sheet-panel`).
- **Não testado:** `next build`, renderização em browser (sem `node_modules` aqui), arrastar do puxador em telemóvel real, Safari/iOS. Corre `npm run test:browser` e `npm run smoke` antes de publicar.
- **Fora de propósito:** o botão voltar do telemóvel NÃO fecha a camada (o vanilla fazia-o com o seu `History`; no Next mexer no histórico por fora do router arrisca recarregar a página). Fecham por Esc, toque fora, arrastar, botão ou mudar de rota. Ficaram como estão (não são folhas): leitor QR, editores de imagem/vídeo e histórias (ecrã inteiro), `sl-modal` da lista de compras (classe do vanilla), caixas de confirmação em linha dos fluxos de dinheiro.


## Fase 16 · Next igual ao www (guia `Sokofy-Next-igual-ao-www.md`)
Estado medido ao abrir este lote: **Fase A e B do guia já estavam feitas** (sem `btn-p`/`btn-o`; `home-identity.css` e `splash.css` carregados na ordem do www; script de tema/acento antes de pintar; `Topbar` com o markup do `buildTopbar()`). O que faltava era a **Fase C** (DOM e CSS embutido de cada página).

### Feito neste lote
- **Explorar** (`/explorar`) = `explorar.html`: `components/home/ExplorarView.jsx` + `app/explorar/explorar.css` (22 KB copiados do `<style>`, só o seletor do cabeçalho passou de `data-page="explorar.html"` para `"/explorar"`). Separadores Explorar/Seguindo/Para si/Vídeos, carrossel (8 slides + banners do admin, swipe, 4 s, pontos, contador), categorias em cartões com `›`, faixa de confiança, Destaques (♡), Tendências, "Reels em alta" com miniaturas, Lojas em destaque (botão Seguir), ordenação, grelha com scroll infinito (rootMargin 600 px).
- **Cartão de produto** (`ProductCard` + `components/marketplace/CartaoAccoes.jsx`): ♡ `.p-fav` e ⋯ `.p-more` do vanilla em todos os cartões (só com sessão). Menu ⋯: Não tenho interesse (com Anular), Silenciar loja, Copiar ligação, Bloquear utilizador, Denunciar produto. `lib/ocultar.js` usa as mesmas chaves do vanilla (`bz_feed_hidden`, `bz_muted_bazars:<id>`).
- **Login** (`/entrar`) = `login.html`: `components/auth/LoginForm.jsx` + `app/entrar/entrar.css` (cartão `auth-card-v3`, campos `af-*` com erro por campo, olho da senha, `bz_last_email`, alerta ok/erro, Google pelo botão escondido do SDK, Facebook, Apple com aviso, esqueleto "A entrar com …").
- **Registar** (`/registar`) = `register.html`: `components/auth/RegisterForm.jsx` + `app/registar/registar.css`. O CSS vem com prefixo `.pg-reg` (8 regras `auth-*` diferem do login e colidiriam na navegação entre as duas). Validação por campo ao sair, força da senha, olhos, sem login social (o original não tem).
- **Menu** (`/menu`) = `menu.html`: `components/menu/MenuLista.jsx` + `app/menu/menu.css` (prefixo `.pg-menu`→`.pg-mn`). Cartão do perfil, ⚙ Definições, pesquisa no menu, atalhos rápidos com selos (mensagens/notificações), cartão "O meu Bazar", 6 grupos (+ Administração), cores por ícone e confirmação de saída. Os destinos `@x` guardam `bz_mais_goto` e abrem `/mais` (o `/mais` do Next ainda não lê essa chave). `?edit=1|info|addr` vai para `/perfil` mas o `PerfilView` ainda não trata `edit`. `components/home/MenuView.jsx` ficou sem uso.
- **Perfil** (`/perfil`) = `profile.html`: `components/auth/PerfilView.jsx` + `app/perfil/perfil.css` (prefixo `.pg-pf`). Cabeçalho, cartão com capa/avatar/chips (upload de foto e capa), "Complete o seu perfil" com anel de %, 6 secções dobráveis (`bz_pf_groups`, a 1.ª aberta), modo escuro, folhas Informações da conta / Editar perfil / Notificações, e `?edit=1|info|addr` (resolve a lacuna do Menu). Privacidade, Segurança e Endereço de levantamento ainda abrem `/definicoes` em vez dos modais do vanilla; os itens `@x` abrem `/mais` (que ainda não lê `bz_mais_goto`).
- **Pessoa** (`/pessoa/[id]`) = `pessoa.html`: `components/perfil/PessoaView.jsx` + `app/pessoa/[id]/pessoa.css` (prefixo `.pg-ps`). O servidor continua a trazer utilizador e publicações (SEO e metadados); o cliente trata amizade, amigos/em comum, seguidores e separadores Publicações/Sobre/Amigos/Fotos. Acções por relação (Adicionar/Aceitar/Cancelar pedido/Remover, Mensagem, Enviar dinheiro, Ver loja, Partilhar), compositor (só no próprio), Intro, grelha de amigos e fotos.
  - Diferenças que ficam: as publicações usam `AnunciosLista` (cartão simplificado), não o `feed-card` do vanilla — isso resolve-se quando se portar o cartão de feed (partilhado com a home); "Enviar dinheiro" abre `/carteira` sem destinatário; a capa/foto do próprio edita-se em `/perfil`; sem lightbox com setas (foto numa folha).
- **`/mais`** passou a ler `bz_mais_goto` (Menu e Perfil abrem a secção certa).
- **Cartão de feed** (`components/social/CartaoFeed.jsx`) = `feedCardHtml`/`feedReelCardHtml` do `home.html`: cabeçalho (avatar, nome, selo Premium, etiqueta Produto/Reel, hora, Seguir, ⋯), etiquetas rápidas `.bz-tag`, carrossel com miniaturas e razão de aspecto, cartão de fundo, sondagem, teaser de Reel, barra de compra (`fc-buy-bar`/`fc-shop-card`), barra de reacções (resumo → quem reagiu, gosto, comentários, partilha, guardar), legenda com menções/hashtags e "Ver mais", duplo toque para gostar, menu ⋯ (Não tenho interesse com Anular, Silenciar loja, Copiar ligação, Denunciar, Apagar no próprio). Usado em `/feed`, `/meu-feed` e na Pessoa (`autor`). Diferenças que ficam: gosto só 1/0 (sem o selector de 7 reacções por pressão longa); fotos 2..N carregam logo (sem o lazy do `bzWakeCarousel`); abrir foto usa uma folha, não o `openFeedPostViewer`; sem pré-visualização de comentários por baixo do cartão; Apagar assume `DELETE /announcements|reels/:id`. `PartilharFeed` ganhou a prop `classe`.
- **Início logado** (`/`, com sessão) = `home.html`: `components/home/HomeLogada.jsx` + `components/home/SeccoesHome.jsx` + `app/home-logada.css` (45 KB do `<style>`, prefixo `.pg-home`) + `lib/home-selecao.js`. Ordem do original: carteira, histórias, compositor (só com bazar) + atalhos `qg4`, Mais + banner Vantagens (roda a cada 5 s com fade; CTA dinâmico para quem não vende), Tendências (4 cartões `hpc`, mais completos primeiro e lojas diferentes), O que fazer agora, Produtos para si (faixa `hpc--s`), Comunidades, barra de separadores (Para si/Seguindo/Amigos/Lojas/Reels, sticky) e feed com `CartaoFeed`. `?tab=following` já funciona. As listas "Recomendados/Mais vendidos/Novidades/Lojas" do servidor deixaram de ser enviadas à home logada (não existiam no original). Diferenças: saldo vem de `/wallet/summary` (o original usa `/wallet/me`); "Foto" abre `/anuncios/novo` (o original abre `openCreateSheet`); sem `VirtualFeed`, sem repor scroll/página ao voltar (`getListState`), sem o ponto de novidades.
- **Correcção no escopo de CSS:** `tools/scope-css.py` tratava mal seletores `html[data-theme="dark"] …`/`:root[…] …` (o prefixo ficava antes e a regra nunca aplicava: modo escuro quebrado em Menu, Perfil e Pessoa). Corrigido e CSS dessas páginas regenerado.
- **Pesquisa** (`/pesquisa`) = `search.html`: `components/marketplace/PesquisaView.jsx` + `app/pesquisa/pesquisa.css` (prefixo `.pg-srch`) + `CartaoBazar` (`bazCardHtml`). Separadores Tudo/Produtos/Bazares/Pessoas, ordenação rápida (5), microfone (pt-PT), sugestões (texto, recentes, categorias e API), "Guardar esta pesquisa" (máx. 12, chave `bz_mem:saved-searches:<id>` igual à do vanilla), estado ocioso (guardadas + recentes), "Quis dizer…", alternativas da Mente e guarda de geração. A pesquisa passou a correr no cliente (como o original; a página já era `noindex`). Pessoas: "Falar" abre `/chat/with/:id` → `/conversas/:id`. Diferenças: sem repor separador/scroll ao voltar; sugestões sem foto.
- **Comparar** (`/comparar`) = `comparar.html`: `CompararView` + `app/comparar/comparar.css` (prefixo `.pg-cp`). Grelha lado a lado, "Mais barato", linhas só quando há dados, "Só diferenças", remover, limpar. Lê a lista do aparelho (`sokofy_cmp`) e aceita `?ids=`. Limite passou de 4 para **3** (como o vanilla); botão "Comparar este produto"/"Remover da comparação" e barra `#pd-cmp-bar` iguais ao `compare.js`, a barra só aparece na página do produto. Diferença: o vanilla guarda em `bz_compare` (ids), o Next mantém `sokofy_cmp` (objectos).
- **Amigos** (`/amigos`) = `amigos.html`: `components/social/Amigos.jsx` + `app/amigos/amigos.css` (prefixo `.pg-fr`). Separadores Amigos/Pedidos/Descobrir com contadores, pesquisa de pessoas (350 ms, ≥ 2 letras), Recebidos·Enviados, Recentes/A–Z, linhas grandes em Pedidos/Descobrir, "N amigos em comum" (folha), menu ⋯ (Ver perfil, Enviar dinheiro, Remover amigo), Confirmar/Apagar/Cancelar pedido, Remover sugestão (`bz_fr_hide`), `?tab=` e guarda de resposta antiga. Diferenças: "Enviar dinheiro" abre `/carteira` sem destinatário (o original abre `Wallet.openTransfer`); a conta de amigos/pedidos deixa de aceitar as duas formas da API que o componente antigo tolerava (usa a forma do vanilla).
- **Páginas legais** (`/termos`, `/privacidade`, `/reembolsos`, `/regras-vendedor`): o HTML foi regenerado a partir de `terms/privacy/refund-policy/seller-guidelines.html` em `lib/legal.js` (as Regras eram uma reescrita em JSX; agora são o original, com `rule-grid`, `cat-tag`, etc.) e o CSS embutido das quatro foi unido em `app/legal.css`. As ligações `.html` passaram a rotas do Next.
- **404** = `404.html`: `components/NaoEncontrada.jsx` + `app/nao-encontrada.css`; glifo, pesquisa (Enter → `/pesquisa?q=`), Ir para o início / Voltar atrás e ligações. Dentro do layout do Next (com cabeçalho e barra), não em ecrã inteiro como o original.
- **Premium** (`/premium`) = `premium.html`: `PremiumView.jsx`/`PremiumAnalytics.jsx` com o DOM `pm2-*` (hero, preço, 3 destaques, 4 grupos de vantagens, analytics com `prem-bar-row` e Top produtos, CSV). A lógica do Next (validação M-Pesa/e-Mola, confirmação, espera pelo STK até 6 min, cancelar pedido pendente) manteve-se; o pagamento e o código abrem em folhas como no original. Diferença: o original faz poll de 5 s × 24 e avisa por toast; o Next mantém o estado "A aguardar confirmação" no cartão.
- **Encomendas** (`/encomendas`) = `my-orders.html`: `EncomendasView.jsx` com o DOM `hm-order` (título por vista, Vendas|Compras, resumo "N em curso, N entregues. Vendeu/Gastou X", 7 filtros com contagem, cartões com morada, passos, aviso da Mente, linhas com miniatura `ol-thumb`, total e acções). As acções continuam em `AccoesEncomenda`/`CompraSegura` (lógica do Next). Diferenças: não ouve `order:updated` em tempo real (o original recarrega a lista); "Avaliar" abre o detalhe em vez de uma folha.
- **Detalhe da encomenda** (`/encomendas/[id]`) = `order-detail.html`: `EncomendaView.jsx` com `hm-page`, cartão Estado (linha do tempo `od-timeline`, passos do escrow quando é compra segura, "próximo passo" e avisos da Mente), painel `CompraSegura`, cartão Artigos (miniaturas, subtotal/total), Entrega, barra `hm-actions` (acções, Histórico em folha, Recibo, Falar com o vendedor), Avaliar e Disputa. Diferenças: sem `order:updated` em tempo real; o "Recibo" mantém o componente do Next.
- **Produtos** (`/produtos`) **não foi portado**: a página do Next é renderizada no servidor com filtros e paginação (SEO) e o `products.html` é um ecrã de 33 KB com folha de filtros; só falta a classe `pp-head2`. Fica para depois, com cuidado para não perder o SEO.
- **Lote de pequenas lacunas:**
  - **Produtos** (`/produtos`): continua no servidor (SEO, formulário GET, paginação), mas com o DOM do `products.html`: cabeçalho `xp-head pp-head2`, faixa de garantias `pp-trust`, linha de pesquisa com botão IA, "Filtros" (com contador) num `<details>`, faixa de categorias `xp-cat` (como no Explorar), grupo de ordenação `exp-sort-btn` e total. `app/produtos/produtos.css` (prefixo `.pg-pp`) + `explorar.css`. Diferenças: filtros sem o slider de preço do original; sem "Perto de mim"; sem scroll infinito (mantém Pager).
  - **Tempo real** nas Encomendas e no Detalhe (`order:updated`): a lista recarrega (400 ms) e o detalhe avisa "Encomenda actualizada.".
  - **Enviar dinheiro** com destinatário: `/carteira?enviar=<id>&nome=…&u=…` abre o envio já com a pessoa escolhida (Pessoa e Amigos). `FluxoEnviar` ganhou `inicial`.
  - **Pessoa**: "Reel" do compositor vai para `/reels/novo`.
  - Correcção de nota anterior: o saldo da home (`/wallet/summary`) é o mesmo endpoint que o vanilla usa na Carteira; não há diferença.
- Novos: `AvatarLoja` (storeAvatar), `BotaoSeguir` (feedFollowBtnHtml), `cldPoster`, ícones `bulb`/`slash`/`bellOff`.
- `npm run check` OK; `test:guardas` 80/80. **Não corrido:** `next build`, browser, telemóvel (sem `node_modules` aqui).

### Por fazer (medido: 384 classes de CSS embutido do www ainda sem definição no Next; 0 já usadas pelo JSX)
Cada uma exige portar o DOM, não só o CSS. Por ordem de impacto (classes em falta): Chat (37), Comunidade (27), Dashboard (26), Carteira (22), Loja `bazar.html` (21), Anúncio (15), Novo produto (11), , Produtos (1), Políticas/404 (≈ 15).
Ponto de partida de cada uma: copiar o `<style>` para `app/<rota>/<nome>.css`, importar só na rota e reproduzir o DOM e as classes (ver `ExplorarView.jsx` como modelo). Medição: `python3 audit3.py` (classes do www sem CSS no Next e se o JSX as usa).

**Regra para CSS de página:** quando uma página redefine regras globais já usadas por outra (como `auth-*`), prefixar com uma classe de página (script usado: `scope_css.py`, em `tools/`). O Next mantém o CSS de rotas visitadas na mesma sessão.

Icones acrescentados ao `Icone`: bell, cart, grid, support, logout, clipboard.


## Fase 16 · Lote 14 (CSS e DOM do vanilla: Chat, Comunidade, Novo produto, Anúncio, Loja)
Cada rota importa o seu `vanilla.css` (escopo `.pg-chat`, `.pg-com`, `.pg-np`, `.pg-an`, `.pg-loja`) e o JSX emite o DOM do `www`.
- **Chat** (`/conversas`, `[id]`, `com/[userId]`) = `chat.html`: `app/conversas/layout.jsx` + `components/social/ChatShell.jsx` (2 painéis; no telemóvel um de cada vez), `Conversas` (barra lateral `.ci`, separadores, pesquisa), `Conversa` (`.chat-hd`, `.msg-row`/`.bubble`, citação, escrever, "Ir para a última"), `chat-ui.jsx`. Ficam fora: menu ⋯ da página, lightbox de imagem; altura móvel assume a barra inferior de 104 px (a confirmar).
- **Comunidade** (`/comunidades/[slug]`) = `comunidade.html`: DOM `fbg-*`. Faltam: editar capa, Convidar/Gerir, pilha de avatares, aba Fotos, compositor com fotos, pesquisa/filtros, cartão de feed completo, regras em modal antes de entrar.
- **Novo produto** = `novoproduto.html`: `ProdutoForm` com campos da escala global, cartão `pmc*` de custos/lucro e validação por campo (também serve a edição).
- **Anúncio** (`/anuncios/novo`) = `anuncio.html`: `AnuncioEditor` com `ann-wrap`/`ann-stage`; enquete e fundo continuam com estilos próprios (o vanilla não os define).
- **Loja** (`/loja/[slug]`) = `bazar.html`: continua no servidor (SEO, JSON-LD); `components/marketplace/LojaPerfil.jsx` com `bzm-*`. Mudar capa/foto faz-se em `/meu-bazar`; sem mapa embutido nem menu ⋮.
- **Não testado:** `next build`, browser, telemóvel, Socket.IO real. `node tools/check.mjs` OK (290 ficheiros).

## Fase 16 · Lote 16 (últimas classes de CSS embutido)
`app/encomendas/encomendas.css` (`filter-scroll-wrap`, `od-grid`, `od-timeline`, `od-summary`, `hm-actions`) importado em `/encomendas` e `/encomendas/[id]`; `app/premium/premium.css` (`prem-pill`, `prem-badge-chip`, `prem-bar`). A auditoria `tools/audit-classes-www.py` já não encontra classes do `www` sem CSS. Faltam só lotes de funcionalidade (Comunidade, Chat, Loja, cartão de feed, início logado).

## Ronda de paridade visual (vanilla ronda 208c)
- Histórias (barra, visualizador, criar), reels de vídeo e de imagens (toque, toque duplo, deslize, mudo, pausa), menus ⋮ por página, nomes no chat, feed/home, notificações e menu.
- **Perfil:** no www o `profile.html` passou a ser a `pessoa.html`; `/perfil` mostra agora o próprio perfil, com edição lá dentro. "Eliminar conta" está em `/definicoes`.
- **Barra inferior:** só em início, feed, reels, explorar, perfil, pessoa e painel, como no www.
- Fase 2: comunidades, os meus produtos, estado vazio do meu feed, notificações e secções das definições (mensagens, pedidos e moradas, dados, bloqueios).
- Fase 3: sons da aplicação (`lib/sfx.js`, `components/Sons.jsx`), secção "Sons e desempenho" nas definições e boas-vindas do painel com os botões na ordem do www.
- **Não portado:** o som de notificação push recebida com a aplicação aberta.
- Verificado num banco de ensaio com API simulada (esbuild + Playwright) e com `npm test`. Sem `next build`, sem aparelho real e sem backend real.

## Qualidade de fotografias e vídeo
- **Envio (`lib/imagem.js`):** redimensiona em passos; escolhe por fotografia a qualidade mais baixa sem diferença visível (SSIM, entre 0,72 e 0,86, a qualidade de partida do vanilla; tecto de 1,5 MB); não recomprime o que já está leve; mantém transparência. Histórias usam 1920 px no lado maior.
- **Entrega (`cld`):** `dpr_auto` sem Client Hints vale 1.0; pede-se 1,5× os px (até 1600). Gasta mais dados que antes; "Poupança de dados" continua a reduzir.
- **Vídeo:** só se regrava no telemóvel se o corte guardar menos de 60% ou o ficheiro passar de 30 MB, com débito mais alto (limitado pelo do original).
- **Fora deste projecto:** a recodificação feita pelo backend/Cloudinary.
- Comentários: ver a secção "Comentários, modais e gestos como no vanilla" no fim.
- Marketing: GA4 e Meta Pixel com consentimento (`NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID`), UTM nas partilhas. Falta actualizar o texto de privacidade.

## Comentários, modais e gestos como no vanilla (Dezembro 2026)
- **Comentários:** folha no próprio cartão (`#cmts-root`), menções e hashtags clicáveis, cartão de perfil, resposta, contador, pré-visualização de 2 comentários no feed e nas comunidades, secção na ficha do produto. A rota `/comentarios/[tipo]/[id]` foi removida.
- **Modais e visores:** visor de fotos (`ui/Visor`), visor de publicação (`social/VisorPost`), menu de foto (loja e perfil), folha de partilha, envio para conversas, reacções com separadores, aviso Premium, calendário, amostras de cor, categoria em 2 níveis, controlo de preço.
- **Gestos e comportamentos:** pinça/duplo toque/arrastar no visor, deslizar e duplo toque na foto do produto, carrinho animado, deslizar para voltar só na app instalada, sem selecção/menu do sistema em ecrãs de toque (no computador mantém-se), avisos de validação próprios.
- **Outros:** regras das propostas, aviso "Baixou de preço", selo "Compre Feliz", chips de hashtags, aviso ao sair do anúncio por publicar, anúncios e hashtag com o cartão do feed.
- **Não portado:** repor a posição do scroll ao voltar a uma lista; som de notificação push com a app aberta.
- **Verificado:** `tools/check.mjs`, 80 testes, `tools/smoke-render.mjs` e um ensaio em Chromium com toques e API simulada. **Sem** `next build`, aparelho real ou backend real.


## Renda v7: frontend (Dezembro 2026)

Trazido de `sokofy-renda-v7/frontend`: páginas `/pro`, `/vagas`, `/eventos`, `/aprender`, `/ads` e `/verificacao`, anúncio patrocinado no Explorar, promoção paga em Meus produtos, plano Premium anual e entradas no menu. Os `confirm()`/`prompt()` nativos foram trocados por `perguntar()`/`pedir()`.

O backend do mesmo zip (rotas e migrações Prisma) não faz parte deste projecto e tem de ser publicado antes.

## Páginas de serviços redesenhadas (Dezembro 2026)

`/vagas`, `/ads`, `/eventos`, `/aprender`, `/pro` e `/verificacao` usam `components/servicos/Base.jsx` e `app/servicos.css`. Pagamentos (incluindo promover produto) passam todos por `usePagamento()`: preço, saldo, e carregamento por M-Pesa/e-Mola na mesma folha. Mesmos endpoints de antes.

## Serviços no feed (Dezembro 2026)

`components/social/ServicosNoFeed.jsx` intercala vagas, eventos, aulas e um anúncio no feed "Para ti" (juntados no cliente; o `/feed` do servidor não mudou). O botão abre `/vagas|/eventos|/aprender?abrir=id`. Candidaturas nunca aparecem.

## Anúncios com foto ou vídeo (Dezembro 2026)

Foto: multipart `image` em `POST /ads`. Vídeo: `EditorVideo` + `videoJobId`. Os dois precisam do `adRoutes.js` actualizado no backend (entregue à parte). Produtos promovidos (`GET /products/featured`) entram no feed com "Ver +".
