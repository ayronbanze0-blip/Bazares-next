# Arquitectura do Sokofy (Next)

## Camadas
| Camada | Onde | Regra |
|---|---|---|
| Páginas | `app/**/page.jsx` | Servidor por omissão (SSR/SEO). Só leem dados e montam componentes. |
| Componentes | `components/**` | `'use client'` só quando precisam de estado/eventos. Pastas por domínio: `auth`, `comercio`, `social`, `forms`, `home`, `perfil`, `admin`. |
| Dados | `lib/api.js` | Único cliente HTTP. Token de acesso em memória, refresh token em `localStorage`. |
| Estado global | `lib/session.jsx` (sessão), `lib/carrinho.jsx` (carrinho) | Providers no `layout.jsx`. Estado local fica no componente; não há outra store. |
| Leitura de dados | `lib/useRequest.js` | Hook `{ dados, erro, carregando, recarregar }` com polling e cache curta. Usar em vez de `useEffect + request + setX`. |
| Validação | `lib/validar.js` | `primeiroErro([[valor, regra…]])`. Regras: `obrigatorio`, `minimo`, `email`, `telefone`, `igual`. |
| Logs | `lib/log.js` | `log.info/warn/error(evento, contexto)` → JSON numa linha; campos sensíveis (`password`, `token`, `pin`…) são ocultados; erros vão para o Sentry se existir. |
| Tempo real | `lib/realtime.js` | WebSocket opcional com recurso ao polling. |

## Erros
1. `components/ErrorBoundary.jsx` envolve cada página (no `layout.jsx`) e as secções arriscadas (`<ErrorBoundary nome="x" compacto>`); repõe-se ao mudar de rota.
2. `app/error.jsx` (erro de rota) e `app/global-error.jsx` (erro do layout) como rede de segurança.
3. `components/SistemaInit.jsx` regista erros e promessas rejeitadas que nenhuma fronteira apanha.

## Sessão
- O token de acesso é renovado ~1 min antes de expirar (lido do JWT em `accessExpira()`), ao voltar ao separador e ao recuperar a ligação.
- Falha de rede nunca termina a sessão (tenta de novo após 5 s, 10 s … até 60 s). Só um 401/403 do servidor expulsa o utilizador.

## Pedidos
- GET iguais em simultâneo (no browser) partilham o mesmo pedido.
- `request('GET', caminho, { ttl: 30000 })` guarda a resposta 30 s. Qualquer POST/PUT/PATCH/DELETE bem-sucedido limpa a cache.
- No servidor (SSR) não há partilha nem cache, para nunca misturar dados de utilizadores.

## Imagens e carregamento
- Entrega: `cld()` já pede `f_auto` (o Cloudinary serve AVIF/WebP conforme o browser). Miniaturas com `loading="lazy"`; imagem principal do produto com `fetchPriority="high"`.
- Envio: `lib/imagem.js` comprime no telemóvel; WebP só com `NEXT_PUBLIC_UPLOAD_WEBP=1` (cai para JPEG se o browser não codificar WebP). AVIF não é codificado no browser (suporte insuficiente).
- Skeletons: `components/Skeleton.jsx` + `loading.jsx` em produtos, pesquisa, lojas, categorias, explorar, loja, produto, comunidades, conversas, encomendas e carteira.
- Code splitting: o painel de comentários carrega só quando se abre (`next/dynamic`); o Firebase já é importado a pedido.

## Design
`app/tokens.css`: medidas, foco visível, transição entre páginas (`app/template.jsx`), skeleton e folha inferior (`.nx-folha`). Respeita `prefers-reduced-motion`. Não altera componentes existentes.

## Tempo real (Socket.IO — já existe no backend: `src/sockets/chatSocket.js`)
`lib/realtime.js` liga com o token de acesso (`auth.token`), renova-o se for recusado e volta a ligar sozinho. URL = host da API (ou `NEXT_PUBLIC_WS_URL`). O domínio do Next tem de estar em `FRONTEND_URL` no backend (CORS do REST e do socket).
| Servidor | Uso no front |
|---|---|
| `chat:join` / `chat:leave` (cliente → servidor) | `Conversa`: entra na sala para receber typing e leitura |
| `message:new` | refresca a conversa |
| `typing:start` / `typing:stop` | "a escrever…" (emitido ao teclar, máx. 1 a cada 2,5 s) |
| `messages:read` (nos dois sentidos) | ✓✓ azul; o cliente emite-o ao ver mensagens por ler |
| `presence:online` / `presence:offline` | ponto verde no chat |
| `notification` | recarrega as notificações |
Sem ligação: chat em polling de 4 s, notificações a 30 s, presença a 30 s por `GET /users/presence`.
Envio de foto no chat: `POST /chat/:id/messages` multipart (campo `image`, 1 por mensagem, texto opcional). Vídeo no chat: o backend ainda não aceita.
