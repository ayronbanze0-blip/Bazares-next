# Sokofy: o que precisa de backend

Levantado pelo frontend e confirmado no código do backend v136 (30/12/2026).
`[x]` feito · `[~]` existe em parte · `[ ]` não existe

## Base (fazer primeiro)
- [~] Identidades Pessoa, Bazar e Empresa; alternar e «Publicar como»
  - «Publicar como» disponível em anúncios, reels, histórias, produtos, serviços, vagas, eventos, Learn e Ads.
  - Falta: publicações nas comunidades; guardar a identidade activa; ligar a publicação ao id da empresa (hoje guarda o nome).
- [x] Membros e permissões (proprietário, administrador, editor, publicidade, recrutador) — feito nesta entrega
  - «Recrutador» só permite, por agora, escolher o nome da empresa numa vaga. A vaga continua a ser da pessoa e o nome da empresa continua a ser texto livre.
- [~] Carteira: saldo reservado e pendente, reconciliação, disputas, idempotência em todas as cobranças
  - Já existia: retido, disponível, pendentes, compra segura, disputas de encomendas, reconciliação e ajustes (admin), pedidoId na maioria das cobranças.
  - Corrigido nesta entrega: reconciliação, gasto de dinheiro retido e cobrança dupla do Pro.
  - Falta: disputas fora das encomendas (bilhetes, Learn, Ads). O dinheiro de bilhetes fica no saldo da conta da plataforma sem bloqueio.
- [ ] Publicação única referenciada pelos módulos (sem duplicados) — precisa de decisão de desenho antes de criar

## Ads e Promote
- [ ] Cobrança CPM e CPC (depois CPV e CPA), orçamento diário e total — hoje é preço fixo por dia
- [~] Objectivos, posicionamentos e público — só há filtro por zona
- [~] Rascunho no servidor, pausar e esgotado; alcance; relatórios diários e por cidade — pausa feita; relatórios só de visualizações e cliques por dia
- [ ] Conta de anunciante, limite de gastos, recibos, detecção de tráfego inválido
- [~] Promote: objectivos, público, pausa e métricas; tabela de preços administrável — só pacotes fixos no código e histórico

## Jobs
- [x] Base de talentos com consentimento
- [x] Retirar candidatura, entrevistas, histórico de estados
- [~] Rascunho, análise, pausa e denúncia de vagas; upload de currículo — pausa e denúncia feitas
- [x] Campos estruturados (salário mínimo e máximo, prazo, número de vagas)

## Events
- [x] Vários tipos de bilhete (VIP, normal), fecho de vendas
- [x] Lista de participantes e estado do pagamento
- [x] Categorias, reembolsos individuais, valores reais de comissão e repasse

## Services
- [x] Serviço como entidade própria (não é um produto)
- [~] Pedidos, propostas, contratações com estados — existe (reserva e orçamento, sem pagamento)
- [~] Rendimentos, avaliações por contratação — avaliações feitas; rendimentos são só o valor acordado, sem pagamento na aplicação

## Learn
- [~] Progresso, conclusões, aulas guardadas, mensagens a alunos — progresso e conclusão feitos (marcados pelo aluno)
- [ ] Reembolsos e análise de conteúdos

## Verificação e Pro
- [~] Documentos (guardados em privado), estados completos, validade, renovação, suspensão
  - Documentos privados: feito. Validade e renovação: só no selo Soko Verification. Falta estados completos e suspensão.
- [~] Critérios da verificação gratuita — só um: mais de 100 000 seguidores
- [ ] Planos, preços, limites e benefícios administráveis; histórico de pagamentos (só nos movimentos da carteira)

## Transversal
- [~] Notificações por módulo com push e e-mail — push existe; e-mail só em encomendas; Ads, Events, Learn, Promote e Pro não notificam
- [~] Administração central com registo de auditoria — falta auditar a verificação
- [~] Limites de uso, validação de ficheiros, moderação — denúncia de vagas, eventos e Learn feita
- [~] Testes de integração, financeiros e de permissões — há testes com base simulada; faltam testes com base de dados real
