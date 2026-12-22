# Sokofy Next — Identidade visual Vanilla (estado V8)

O Vanilla continua a ser a referência visual oficial. O Next.js deve reproduzir a mesma identidade, mantendo cores, tipografia, componentes, hierarquia, espaçamentos, animações e comportamento responsivo.

## Arquitectura actual

- `app/styles/vanilla/shared.css`: CSS partilhado extraído do CSS global Vanilla.
- `app/styles/vanilla/pages/*.css`: 80 folhas individuais, uma por rota Next.js.
- `app/legacy.css`: cópia original do CSS Vanilla, preservada para referência e regressão; já não é importada pelo layout.
- `app/styles/vanilla/CSS-ROUTES-MANIFEST-V8.json`: inventário das 80 rotas e respectivas folhas CSS.
- `app/styles/vanilla/CSS-MIGRATION-V8-REPORT.md`: relatório da auditoria, correcções, testes e limitações.

## Integridade

Foram preservados os 6.151 grupos de seletores do CSS Vanilla original, sem grupos em falta. Também foram recuperados blocos `<style>` inline das páginas HTML Vanilla e consolidadas folhas locais de páginas Next.js.

## Limite actual

A migração de CSS e a organização por rota não provam, por si só, equivalência visual pixel-perfect. O build de produção e a comparação de screenshots no browser ainda estão pendentes. Consultar o relatório V8 antes de considerar a migração visual encerrada.

## Correcção de 22/12/2026 (substitui a divisão V8)
- `app/styles/vanilla/shared.css` é o `www/css/style.css` sem alterações (só com o comentário partido corrigido).
- `app/styles/vanilla/pages/*.css` contém o `<style>` da página vanilla correspondente, limitado à rota por `html[data-pg]` com `:where()` (não altera a especificidade). Ver `lib/rota-css.js` e `components/RotaCss.jsx`.
- Nunca colocar no CSS global estilos de uma só página: o CSS global do Next persiste entre rotas.
- Várias páginas continuam com JSX simplificado em relação ao vanilla; o CSS sozinho não as iguala.
