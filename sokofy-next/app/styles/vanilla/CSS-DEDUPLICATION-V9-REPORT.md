# Sokofy Next — Auditoria CSS V9: deduplicação e isolamento

## Resultado

- **2.897 declarações CSS duplicadas exactas removidas** sem comparar folhas de rotas diferentes.
- **41 declarações conflituantes removidas** de folhas Next que contrariavam a referência Vanilla: `hero-landing.css` (3), `home-identity.css` (17), `escrow.css` (16) e `criacao.css` (5).
- **0 conflitos de selector/propriedade entre a base Vanilla e as folhas globais Next verificadas** depois da limpeza.
- 80/80 folhas individuais por rota preservadas.
- 4 folhas específicas passaram do `layout.jsx` para os componentes que realmente as utilizam.
- `legacy.css` continua preservado como arquivo de referência, sem import em runtime.
- `legacy.css` é byte a byte igual a `www/css/style.css` do APK Vanilla: **SIM**.

## Isolamento de estilos

| Folha | Import agora em | Efeito |
|---|---|---|
| `hero-landing.css` | `components/home/Landing.jsx` | Só é carregada com a landing pública. |
| `home-page.css` | `components/home/HomeLogada.jsx` | Só é carregada na home autenticada; preserva o CSS inline original de `home.html`. |
| `meu-bazar.css` | `components/forms/MeuBazar.jsx` | Só é carregada no formulário/área do Bazar. |
| `meus-produtos.css` | `components/comercio/MeusProdutosView.jsx` | Só é carregada na gestão dos produtos. |

`criacao.css` continua no conjunto global por conter estilos de vários editores e fluxos. Foram removidas as declarações de truncagem de `.rc-card-title` que conflitavam com as regras específicas da rota `/rascunhos`; tipografia e cor foram preservadas.

## Política de cascata

1. `styles/vanilla/shared.css` é a base activa partilhada.
2. As folhas individuais de rota contêm apenas regras exclusivas daquela rota; cada uma é comparada com a base global.
3. Folhas de rotas diferentes nunca são usadas como baseline umas das outras.
4. Folhas de componentes são carregadas junto dos componentes que as utilizam, em vez de serem globais sem necessidade.
5. Diferenças entre `root.css` e `home-page.css` foram preservadas porque correspondem aos dois estados originais do Vanilla: visitante e utilizador autenticado.
6. `legacy.css` não é importado pela aplicação. Os testes de browser passaram a ler `styles/vanilla/shared.css`, que é o CSS realmente activo.

## Validação executada

- `node tools/check.mjs`: **passou**, sem erros estáticos. Mantém 10 avisos preexistentes sobre APIs de browser, endpoints que não aparecem no inventário Vanilla e variáveis de build.
- `node --test tests/identidade.test.js`: **5/5 testes passaram**.
- Parsing estático de todos os ficheiros CSS: **0 erros**.
- Imports CSS individuais por rota: **80/80**.
- Conflitos globais selector/propriedade entre Vanilla e Next: **0 detectados** na análise estática.
- Build de produção: não executado nesta sessão.
- Screenshots de browser e equivalência visual pixel-perfect: não verificados.

## Limites

A análise estática consegue detectar repetições e declarações contraditórias no código, mas não prova equivalência visual. Estados dinâmicos, breakpoints, conteúdo real e diferenças de DOM ainda exigem build e comparação no navegador.
