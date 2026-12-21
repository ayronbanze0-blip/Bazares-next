# Sokofy (Next) — guia de testes

## 1. Arrancar (5 minutos)
```bash
npm install
cp .env.example .env.local     # já traz os valores públicos; muda NEXT_PUBLIC_SITE_URL para o teu URL de teste
npm test                       # verificação estática + renderização de 62 páginas (com API simulada)
npm run smoke:api              # confirma que o backend real responde com a forma que o Next espera
npm run dev                    # http://localhost:3000
```
Para testar em produção local: `npm run build && npm start` (o `prebuild` corre a verificação estática sozinho).

`npm run smoke:api` com conta de teste (só faz GET e o login; não cria nem altera nada):
```bash
TEST_EMAIL=teste@exemplo.mz TEST_PASSWORD=*** npm run smoke:api
```

## 2. Configuração que só tu podes fazer
1. **CORS no backend (Render):** autorizar a origem do Next (`http://localhost:3000` e o domínio de teste). Sem isto o login e todos os pedidos do browser falham.
2. **Google e Facebook:** adicionar o domínio de teste às origens autorizadas (Google Cloud Console) e aos domínios da app (Facebook Developers).
3. **Alojamento (Cloudflare Workers, já preparado):** o projecto traz `wrangler.jsonc`, `open-next.config.ts` e `.env.production`. No painel do Cloudflare (Workers Builds) define:
   - **Build command:** `npx opennextjs-cloudflare build`
   - **Deploy command:** `npx wrangler deploy`
   - **Nome do Worker:** `sokofy` (igual ao `name` do `wrangler.jsonc`; se for outro, muda o ficheiro, incluindo o `service` em `services`)
   Não uses `output: 'export'` no `next.config.js` (é o que partiu o build do doi) e não deixes o Cloudflare "auto-configurar": com estes ficheiros ele não tenta.
4. **Chaves e dinheiro:** `/wallet.html`, `/admin-*.html`, `/finance.html` e `/premium.html` são o vanilla servido de `public/`. Se mudares o domínio da API, muda também `BAZARES_API_BASE` em `public/js/config.js`.
5. **APK:** em `capacitor.config.json` troca `SEU-DOMINIO-DO-NEXT` e gera de novo.

## 3. O que `npm test` verifica (e o que não)
Verifica: todos os imports e exports existem; nenhuma página de servidor usa hooks/handlers; todas as ligações internas e os 55 redirects apontam para rotas reais; as 106 chamadas à API existem no vanilla com o método certo; as 62 páginas renderizam sem erro (com sessão e sem sessão), mostram erro limpo com a API em baixo e `notFound` quando o recurso não existe.
Não verifica: o que acontece depois de carregar (cliques, formulários, efeitos), o CSS no telemóvel, nem as respostas reais do backend (para isso, `smoke:api` e a lista abaixo).

## 4. Lista de testes manuais (por ordem de risco)
Faz no telemóvel, com uma conta comprador e uma conta vendedor de teste. Marca o que falhar e diz-me o passo e a mensagem.

**Conta**
- [ ] Registar com email · verificar email · entrar · sair · recuperar palavra-passe
- [ ] Entrar com Google; entrar com Facebook
- [ ] Recarregar a página logado: mantém a sessão (refresh token)
- [ ] Perfil: mudar nome e foto; Definições

**Comprar**
- [ ] Home · pesquisa · categoria · página de produto (partilhar o link: pré-visualização)
- [ ] Favoritar · adicionar ao carrinho · alterar quantidade · remover
- [ ] Checkout (usa valores baixos): endereço · método de pagamento · confirmação
- [ ] Encomendas: estado, linha do tempo, cancelar (se aplicável) · avaliar após ENTREGUE

**Vender**
- [ ] Criar/editar `/meu-bazar` (foto e capa) · novo produto com fotos · editar · desactivar
- [ ] Encomendas recebidas: confirmar e marcar como enviada · Painel
- [ ] Anúncio: criar, editar texto e fotos; abrir um com enquete (vai para o editor completo)

**Social**
- [ ] Reels: gosto, comentário · Explorar · Comunidades · Amigos (pedir, aceitar) · Conversas (enviar mensagem)
- [ ] `/pessoa/<id>` de outro utilizador · `/ranking`

**Híbrido (vanilla em `public/`)**
- [ ] `/carteira` → "Depositar / Levantar / Transferir" abre `/wallet.html` **já com sessão**
- [ ] `/admin` (conta ADMIN) → "Dinheiro e chaves" abre cada página sem pedir login
- [ ] Voltar do vanilla para o Next (menu) mantém a sessão

**Sistema**
- [ ] Parar o backend: as páginas mostram "Sem ligação ao servidor" e "Tentar de novo"
- [ ] `/sitemap.xml` e `/robots.txt` · instalar como PWA · notificação push
- [ ] Redirects antigos: `/home.html`, `/product.html?id=…`, `/bazar.html?slug=…`

## 5. Como reportar
Diz-me: a rota, o que fizeste, o que esperavas e a mensagem (ou captura). Se o `next build` falhar, cola só o primeiro erro.

## 5. Dinheiro (fase 14): testar antes de abrir ao público
Usa duas contas de teste e valores mínimos. Marca cada passo e confirma o saldo e o recibo no fim.
- [ ] Definir PIN; mudar PIN; PIN errado 5× bloqueia e mostra os minutos; repor com palavra-passe
- [ ] Depósito manual: enviar comprovativo → admin aprova em `/admin/carteiras` → saldo sobe uma só vez
- [ ] Depósito STK: pedir, confirmar no telemóvel, ver "Saldo carregado"; repetir e cancelar; deixar expirar
- [ ] Toque duplo e "Voltar atrás" em Levantar/Enviar não criam dois movimentos (mesma `idempotencyKey`)
- [ ] Levantar: taxas mostradas = taxas cobradas; cancelar antes do pagamento devolve tudo; admin paga e rejeita (devolve o valor)
- [ ] Enviar a outra conta; pedir dinheiro, recusar, cancelar e pagar um pedido
- [ ] Recibo de cada tipo de movimento; extrato CSV abre no Excel
- [ ] `/admin/carteiras` → Reconciliação: 0 diferenças depois de todos os testes
- [ ] Contribuição do vendedor: pagar com carteira e por STK; comprovativo → admin confirma em `/admin/financas`
- [ ] Premium: STK, cancelar pedido, resgatar código, admin conceder/revogar
- [ ] Disputa: abrir (comprador), responder (vendedor), cancelar; admin resolve em `/admin/disputas`
- [ ] Sem rede a meio de um envio: ao voltar, confirmar nos movimentos se o envio entrou uma só vez
