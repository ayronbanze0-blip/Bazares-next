# Sokofy Business: o que está feito e o que precisa de servidor

## Feito nesta ronda (sobre a v98)
- Corrigido: `Vendedor.jsx` repetia os ids `clientes`, `relatorio` e `alertas` e tapava os ecrãs originais. Agora há um ecrã de cada (guardado por `tests/business.test.js`).
- Entrada única em `components/business/indice.js`, com pesquisa no centro.
- Folhas novas em `components/business/centro.jsx`; uma falha numa folha já não derruba a cadeia.

## A confirmar no backend
Chamados pelo frontend (desde a v98) mas ausentes de `lib/endpoints.json`:

| Método e caminho | Usado em |
|---|---|
| GET `/customer-notes`, PUT `/customer-notes/:buyerId` `{note}` | nota privada do cliente e CSV |
| POST `/service-requests`, GET `/service-requests/mine`, PATCH `/service-requests/:id` `{action, price}` | reservas, orçamentos, resumo de serviços |

Se não existirem: as notas não aparecem; as reservas e o resumo mostram erro.

## Contratos propostos (sem botões no frontend até existirem)
| Área do plano | Contrato proposto |
|---|---|
| Promote: pausar, cancelar, resultados | PATCH `/boosts/:id` `{status}`; GET `/boosts/:id/stats` → `{views, clicks, orders}` |
| Ads: idade, interesses, posicionamentos | POST `/ads` com `{ageMin, ageMax, interests[], placements[]}`; GET `/ads/estimate` → `{reach}` |
| Ads: limite de gasto que bloqueia | PUT `/ads/account` `{monthlyLimit}` |
| Events: VIP, lista de participantes, prazo de venda | `tickets[{name, price, quantity, salesEndAt}]` em POST `/events`; GET `/events/:id/attendees` |
| Jobs: entrevistas, pacotes, subscrição de empregador | PATCH `/jobs/applications/:id` `{interviewAt}`; GET/POST `/employer/plans` |
| Pro: planos anual/mensal, cancelar | GET `/pro/plans`; POST `/pro/subscribe` `{planId}`; POST `/pro/cancel` |
| Várias lojas | GET `/bazars/mine`; `bazarId` nas rotas `/seller/*` |
| Verificação de empresa com documentos | POST `/verification` multipart `{type, documentNumber, files[]}`; estados `PENDING, IN_REVIEW, APPROVED, REJECTED, EXPIRED, APPEAL` |

Documentos de identidade exigem armazenamento privado e política de retenção no servidor antes de haver formulário.

## Campos guardados na descrição (até o servidor os ter em separado)
- Vagas: competências, escolaridade, experiência. O `salary` vai como campo próprio em POST `/jobs` (o ecrã já o mostrava); confirmar que o servidor o aceita.
- Eventos: organizador e hora de fim.
Proposta: `skills[]`, `education`, `experience` em POST `/jobs`; `organizer`, `endsAt` em POST `/events`.

## Desenho do bilhete (Soko Events)
Hoje o desenho (modelo, cores, imagem, mensagem) fica no aparelho de quem o fez (`localStorage`, chaves `sk-bilhete:*`).
O comprador não vê o desenho do organizador. Para ver, o servidor precisa de:
- guardar no evento `ticketDesign`: `{ modelo: 'classico'|'poster'|'simples', tema: 'oceano'|'noite'|'rubi'|'violeta'|'floresta'|'sol', imagem: 'https://…' ou '', posicao: 0–100, mensagem: até 80 letras, preco: bool, nome: bool }`, só alterável pelo organizador;
- receber o envio da imagem do evento (ex.: `POST /events/:id/cover`, multipart) e devolver `imageUrl`;
- devolver `ticketDesign`, `imageUrl` e `price` em `tickets[].event` de `GET /events`, e permitir CORS na imagem (para se poder descarregar o bilhete).
O frontend já lê `event.ticketDesign` e `event.imageUrl`; falta só o botão de guardar no servidor.

## Cartazes (anúncios, produtos, cupões, vagas, serviços, loja)
Gerados no telemóvel (`components/criacao/Cartaz.jsx`). Nos anúncios a imagem segue no `POST /ads` já existente (campo `image`), por isso é a que o público vê.
Nos restantes a imagem é para descarregar ou partilhar; não altera a página do produto, da vaga ou da loja. O QR usa `NEXT_PUBLIC_SITE_URL` (ou o endereço actual).

## Botão do anúncio
A escolha vai no fim do `link` (`#botao=comprar`) porque `POST /ads` não tem campo próprio. Confirmar que o servidor guarda o link com o `#`.
Se passar a haver campo `cta`, mover para lá (`lib/botao-anuncio.js`).
