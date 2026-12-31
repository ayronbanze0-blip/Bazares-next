# Fase 01 — Sheet Engine (secção 14 do plano)

1. Auditar folhas actuais — feito (tabela abaixo)
2. Melhorar Camada.jsx — feito: trilho de navegação e classe de nível
3. Melhorar SelectFolha.jsx — feito: pesquisa em listas longas
4. Sheet Stack — já existia (lib/camadas.js)
5. Nested Sheets — já existia (useCadeia)
6. Sheet Context — feito: useFolha() (nivel, voltarA)
7. Sheet History — feito: cadeia reposta ao voltar
8. Uniformizar transições — feito nas cadeias; restantes folhas mantêm a subida

Da secção 01, ainda por fazer: avançar (forward), links directos fora do Business, gestores globais de gavetas e notificações, permissões e métricas de folhas.

## Auditoria
| Ficheiro | Folhas declaradas | Usa cadeia |
|---|---|---|
| components/Aprender.jsx | 1 | — |
| components/AvisoPremium.jsx | 1 | — |
| components/BottomNav.jsx | 1 | — |
| components/FolhasCompras.jsx | 0 | sim |
| components/FolhasContexto.jsx | 0 | sim |
| components/FolhasDia.jsx | 0 | sim |
| components/FolhasFerramentas.jsx | 0 | sim |
| components/FolhasPost.jsx | 0 | sim |
| components/FolhasProduto.jsx | 0 | sim |
| components/Gestos.jsx | 1 | — |
| components/JoinButton.jsx | 1 | — |
| components/MenuPagina.jsx | 1 | — |
| components/Vagas.jsx | 1 | — |
| components/admin/AdminMonitorizacao.jsx | 1 | — |
| components/auth/DefinicoesView.jsx | 1 | — |
| components/business/Folhas.jsx | 1 | — |
| components/comercio/EncomendaView.jsx | 1 | — |
| components/comercio/MeusProdutosView.jsx | 1 | — |
| components/comercio/ReciboEncomenda.jsx | 1 | — |
| components/descoberta/Cadeia.jsx | 1 | — |
| components/ecossistema/Business.jsx | 0 | sim |
| components/financeiro/Folha.jsx | 1 | — |
| components/financeiro/PremiumView.jsx | 2 | — |
| components/forms/MeuBazar.jsx | 1 | — |
| components/forms/SeletorCategoria.jsx | 2 | — |
| components/lista/ListaCompras.jsx | 1 | — |
| components/mais/Mais.jsx | 1 | — |
| components/marketplace/CartaoAccoes.jsx | 2 | — |
| components/marketplace/LojaPerfil.jsx | 1 | — |
| components/perfil/EdicaoPerfil.jsx | 4 | — |
| components/produto/CompraProduto.jsx | 1 | — |
| components/produto/DetalheCliente.jsx | 1 | — |
| components/servicos/Base.jsx | 1 | — |
| components/social/AccoesUtilizador.jsx | 2 | — |
| components/social/Amigos.jsx | 2 | — |
| components/social/Conversa.jsx | 1 | — |
| components/social/Conversas.jsx | 1 | — |
| components/social/EditarComunidade.jsx | 1 | — |
| components/social/FolhaEnviar.jsx | 1 | — |
| components/social/FolhaPartilhar.jsx | 1 | — |
| components/social/Historias.jsx | 1 | — |
| components/social/ListaPessoas.jsx | 1 | — |
| components/social/Moderacao.jsx | 3 | — |
| components/social/Reactores.jsx | 1 | — |
| components/social/TextoRico.jsx | 1 | — |
| components/social/VisorPost.jsx | 1 | — |
| components/ui/Camada.jsx | 3 | — |
| components/ui/CampoData.jsx | 1 | — |
| components/ui/Dialogos.jsx | 2 | — |
| components/ui/MenuFoto.jsx | 1 | — |
| components/ui/SelectFolha.jsx | 1 | — |
