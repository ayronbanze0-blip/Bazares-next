# Sokofy Next — Auditoria de identidade visual e migração CSS V8

## 1. Objectivo

O Vanilla é a referência visual oficial. O Next.js deve manter a mesma identidade visual, sem redesenhar arbitrariamente os ecrãs. A migração tecnológica pode melhorar organização, reutilização, acessibilidade e manutenção, mas não deve substituir o design desenvolvido no Vanilla.

## 2. Arquitectura CSS corrigida

### Antes da V8

- `app/layout.jsx` carregava `app/legacy.css` inteiro.
- Cada uma das 80 rotas também importava um ficheiro gerado a partir do mesmo CSS global.
- A auditoria encontrou cerca de 92,8% de regras repetidas entre os ficheiros por rota e `legacy.css`.
- As folhas locais de várias páginas estavam separadas e não centralizadas no directório por rota.
- Os estilos inline existentes em várias páginas HTML Vanilla não tinham sido incluídos na extracção V7.

### Depois da V8

- `app/layout.jsx` carrega `app/styles/vanilla/shared.css`.
- `app/legacy.css` foi preservado, byte a byte, como cópia de referência e deixou de ser importado pelo layout.
- Existem 80 folhas individuais em `app/styles/vanilla/pages/`.
- As regras do CSS original foram repartidas: regras partilhadas ficam em `shared.css`; regras exclusivas ficam na folha da rota correspondente.
- Foram extraídos 41 blocos `<style>` das páginas Vanilla mapeadas (incluindo a home autenticada), num total de 285.180 bytes de CSS de origem.
- Foram consolidadas 22 utilizações de folhas locais nas folhas canónicas por rota. O CSS do comparador continua também disponível para o componente global de comparação.

### Integridade da migração

- CSS original: 6.151 grupos de seletores.
- Grupos de seletores originais em falta após a divisão: **0**.
- `app/legacy.css` e `www/css/style.css` têm o mesmo SHA-256: `d239e010f74d569fb3e7ff31443e41b043b489d8ab047f0a66ade703fa11d735`.
- 80/80 páginas importam a folha individual correspondente.
- 48 rotas têm regras exclusivas; 32 usam apenas o design system partilhado. Isto não significa que estejam sem CSS: significa que os seus componentes usam estilos comuns e não precisam de regras exclusivas adicionais identificadas pela extracção.

## 3. Auditoria e correcções estruturais

### Chat — `/conversas`

- O Vanilla apresenta uma composição de duas colunas em desktop: lista de conversas e painel vazio/activo.
- O Next apresentava apenas uma lista simples, com cartões `nx-loja`, sem reproduzir a composição do Vanilla.
- A página foi reorganizada com `chat-root`, `chat-sidebar`, `chat-pane`, `chat-list-inner` e classes de item `ci-*`.
- Pesquisa, filtros, estado online, não lidas, fixação, silenciamento, arquivo e menu de contexto foram mantidos.
- O botão BazarBot passou para o padrão flutuante `chat-bot-fab`.
- Em ecrãs móveis, a lista ocupa o ecrã; em desktop, o painel vazio aparece ao lado.

### Thread — `/conversas/[id]`

- O Next usava cartões de mensagem com estilos inline e uma composição diferente.
- A estrutura foi adaptada para `chat-hd`, `chat-msgs`, `msg-row`, `bubble`, `bubble-meta`, `reply-bar` e `chat-inp-bar`.
- Foram preservados envio de texto/fotografia, estados de entrega/leitura, presença, indicador de escrita, resposta, encaminhamento, ocultação local e aviso anti-burla.

### Feedback visual

- Foram removidos os dois `window.alert()` encontrados nos formulários de produto e anúncio.
- As falhas parciais de upload passam a utilizar o sistema de toast `avisar(..., 'warn')`, consistente com o restante produto.
- Pesquisa estática final não encontrou `window.alert`, `window.confirm`, `alert()` ou `confirm()` em `app/` e `components/`.

## 4. Validações executadas

| Verificação | Resultado |
|---|---:|
| Rotas App Router com CSS individual | 80/80 |
| Ficheiros CSS por rota | 80 |
| Grupos de seletores Vanilla preservados | 6.151/6.151 |
| Grupos originais em falta | 0 |
| Erros de parsing CSS | 0 |
| Erros de parsing JSX/JS/TS | 0 |
| `node tools/check.mjs` | Passou |
| `window.alert/confirm` em app/components | 0 encontrados |

O verificador estático continua a emitir 10 avisos: utilização de APIs do browser em `lib/mente.js` e `app/layout.jsx`, e endpoints que não aparecem no inventário Vanilla (`AdminCarteira`, `AdminFinancasPremium`, `CompraSegura` e `financeiro/fluxos`). Estes avisos não foram silenciosamente ignorados; precisam de validação contra o backend actual.

## 5. O que ainda não pode ser declarado concluído

1. **Paridade pixel-perfect das 80 rotas:** não foi possível executar a aplicação num browser nesta sessão. Não há comparação de screenshots Vanilla/Next na mesma viewport.
2. **Build de produção:** `npm install --no-audit --no-fund --ignore-scripts` excedeu o tempo disponível; o ZIP não inclui `node_modules`, pelo que `next build` não foi executado.
3. **Estados dinâmicos:** estados vazios, carregamento, erro, sucesso, utilizador autenticado/não autenticado e dados reais ainda precisam de comparação visual por rota.
4. **Rotas administrativas:** algumas rotas Next partilham páginas HTML Vanilla de administração como referência. A equivalência de cada separador precisa de ser confirmada com dados e permissões reais.
5. **Classes geradas em runtime:** classes construídas dinamicamente por dados ou lógica JavaScript podem não ser detectadas apenas pela análise estática.
6. **Dispositivos:** falta uma ronda de screenshots em telemóvel estreito, telemóvel normal, tablet e desktop.

## 6. Próxima ronda de validação visual

A ordem recomendada para a comparação manual/browser é:

1. `/` e home autenticada;
2. `/conversas` e `/conversas/[id]`;
3. `/feed`, `/meu-feed`, `/reels` e `/comunidades`;
4. `/produto/[id]`, `/loja/[slug]`, `/produtos` e `/pesquisa`;
5. `/novo-produto`, `/anuncios/novo` e edição;
6. `/carteira`, `/checkout`, `/encomendas` e detalhe;
7. `/dashboard`, `/perfil`, `/premium`;
8. restantes rotas administrativas e legais.

**Conclusão:** a V8 corrige a arquitectura de distribuição do CSS, recupera estilos inline que a V7 ignorava, consolida as folhas por rota e corrige duas divergências estruturais evidentes no chat. A identidade visual está melhor preservada no código, mas a igualdade visual total só pode ser confirmada depois do build e da comparação de screenshots em browser.
