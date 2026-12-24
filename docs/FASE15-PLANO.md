# Fase 15 — plano de migração da Ronda 208C (estado real)

Base: `sokofy-next` fase 14 (o zip enviado). Fonte vanilla disponível: só o que está em `public/` (não veio `my-bazar.html` original, só o `/meu-bazar` parcial do Next).

## Funcionalidades
| # | Item | Prioridade | Estado |
|---|---|---|---|
| 1 | Meu Bazar completo | P0 | **Parcial.** `/meu-bazar` faz criar/editar (nome, categoria, descrição, localização, telefone, foto, capa). Falta: gráfico de vendas, promoção da loja, rascunho local, identidade visual, configurações comerciais. **Precisa do `my-bazar.html` original** (não está no zip). |
| 2 | Editor de Reels (`newreels.html` + `video-editor.js`) | P0 | **Feito (lote 4)**: `ReelEditor` + `EditorVideo` (corte, formato, velocidade, filtros, ajustes, texto, autocolantes, música, capa, recorte no telemóvel, rascunho automático). Serve também as histórias de vídeo |
| 3 | Editor de Histórias (`historia.html`) | P0 | **Feito (lotes 3 e 4)**: foto, texto, vídeo e edição |
| 4 | Editor de Anúncios (enquete, fundo, produto ligado) | P0 | **Feito (lotes 2 e 3)**: `AnuncioEditor`, já com editar foto antes de publicar |
| 5 | Editor de imagens (`image-editor.js`) | P1 | **Feito (lote 3)**: `EditorImagem` (cortar, proporção, rodar, espelhar, zoom, filtros, brilho/contraste/cor, desfazer). Ligado a posts, produtos (fotos novas) e histórias |
| 6 | Rascunhos | P1 | **Feito.** Produto, post, história e reel guardam e retomam |
| 7 | Kit do vendedor | P1 | **Feito (lote 1)** |
| 8 | Lista de compras | P1 | **Feito (lote 1)**, com botão no produto |
| 9 | Analytics (`analytics.js`) | P1 | **Feito (lote 5)**: `lib/analytics.js`, mesmo vocabulário e envelope; privacidade por omissão (ver MIGRACAO.md). O backend já tem `POST /analytics/events` |
| 10 | QR local | P1 | **Feito (lote 1)**: `lib/qr.js`, usado no kit. Falta usá-lo nas lojas/produtos |
| 11 | Login Apple | P1 | **Bloqueado:** precisa de Service ID (`APPLE_CLIENT_ID` vazio) e domínio autorizado |
| 12 | Admin API (`admin-api.html`) | P2 | **Feito (lote 6)**: `/admin/api` |
| 13 | Admin monitorização | P2 | **Já existe** (`/admin/monitorizacao`) |
| 14 | Admin relatórios | P2 | **Já existe** (`/admin/relatorios`) |

## Módulos JS
| Módulo | Decisão |
|---|---|
| qr-local.js | Migrado (`lib/qr.js`) |
| brand-kit.js | Migrado (`lib/kit-marca.js`) |
| image-compress-worker.js, media-compress.js | **Analisar:** `lib/imagem.js` já comprime na thread principal; o worker (OffscreenCanvas) é ganho de fluidez, não de função. Migrar com o editor de imagens |
| video-editor.js, image-editor.js | **Migrados** (`EditorVideo`, `EditorImagem`); ficheiros antigos apagados |
| mentions.js (@utilizador) | **Migrado (lote 2)** em `TextoComMencoes`, usado no editor de posts. Falta ligar aos comentários |
| action-queue.js, offline-store.js | **Migrados (lote 5)**: `lib/fila-acoes.js` e `lib/cache-offline.js`. Ficheiros vanilla apagados no lote 6 |
| virtual-feed.js | Não migrar já: `/feed` e `/reels` usam cursor + IntersectionObserver; só vale a pena se o feed ficar lento com 100+ itens |
| native-bridge.js | Só faz sentido com o projecto Capacitor/Android (não veio nos zips) |
| maps.js | Sem uso no Next hoje (MapLibre + OpenFreeMap). Migrar só quando houver página que precise de mapa (checkout/moradas) |
| mente.js | **Não migrar** (já substituído por `lib/encomendas.js` e componentes, ver fase 5B) |
| analytics.js | Migrado (item 9) |

## Ordem proposta para os lotes seguintes
1. ~~Editor de anúncios + `mentions` + rascunho de post~~ (feito, lote 2).
2. ~~Editor de histórias + rascunho~~ (feito, lote 3).
3. ~~Editor de imagens~~ (feito, lote 3).
4. ~~Editor de reels~~ (feito, lote 4; falta testar no Android real).
5. ~~Analytics, fila de acções e cache offline~~ (feito, lote 5).
6. Meu Bazar completo: **bloqueado**, precisa do `my-bazar.html` original (e dos campos que `PUT /bazars/me` aceita).
