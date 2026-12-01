# T-031b — Inter, preços alinhados, cantos, sombras e escala de 4 px

- **Serviço:** Web
- **Depende de:** T-031a
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). O texto passa a usar Inter mesmo sem internet, os
preços ficam alinhados de um cartão para o outro, e cantos e sombras seguem a I-16. A escala de espaçamento de 4 px
fica pronta para a fase I.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] Inter Variable vem empacotada pelo build (`@fontsource-variable/inter`, só o subconjunto latin), sem chamada ao Google Fonts.
- [x] Texto base em 15–16 px; títulos firmes.
- [x] Todo preço usa números de largura fixa (`tabular-nums`).
- [x] Cantos de 6–8 px e sombras quase invisíveis, vindos de tokens e aplicados no CSS todo.
- [x] Escala de espaçamento em tokens (múltiplos de 4 px) definida, sem migrar o CSS antigo.
- [x] Os testes de página e o teste de tokens da T-031a continuam verdes.

## Testes esperados
- Vitest, tokens como dados: os tokens de canto e de espaçamento existem e são múltiplos de 4 px (cantos de 6–8 px).
- O build não referencia `fonts.googleapis.com`.
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Migrar os espaçamentos do CSS antigo para a escala (fase I, tela a tela).

## Notas / decisões tomadas durante a tarefa
- Dependência nova: `@fontsource-variable/inter`, para ter a fonte versionada no build, sem Google Fonts.
- Mexe no mesmo CSS da T-031d: fazer uma depois da outra.
- Fonte: em vez de importar o `wght.css` do pacote (que traz todos os subconjuntos: cirílico, grego, vietnamita...),
  o `index.css` declara um único `@font-face` 'Inter Variable' apontando para
  `@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`. O Vite copia só esse arquivo (~48 kB) para
  `dist/assets`. 'Segoe UI'/system-ui ficam como reserva na pilha.
- Texto base: token `--font-size-base: 15px` aplicado no `body`; os `rem` continuam sobre os 16 px do navegador.
  Títulos: h1 700, h2 650, h3 600, tracking levemente negativo.
- Preços: componente `components/Price.tsx` (`<span class="price">`), com `.price { font-variant-numeric: tabular-nums }`.
  Todas as telas que mostravam preço (vitrine, produto, carrinho, pedido, pedidos, envios) passam a usá-lo.
  `Price.test.tsx` confere na vitrine, no produto e no carrinho que todo texto "R$ ..." está num `.price`, e que nenhum
  `.tsx` fora do `Price` chama `formatPrice` (cobre pedidos e envios).
- Cantos: `--radius` 8 px, `--radius-sm` 6 px (antes 6/4). `--radius-round` (999 px) só para o contador do carrinho,
  que antes tinha 10 px literal. Teste: todo `border-radius` do CSS é token ou `50%` (bolinha da linha do tempo).
- Sombras: `--shadow-lg` caiu para `0 2px 8px / 0.08` (antes 10 px / 0.1). Teste: sombras do claro com opacidade
  ≤ 0,08 e desfoque ≤ 8 px; todo `box-shadow` do CSS é token ou `none`.
- Espaçamento: `--space-1` … `--space-16` (4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px), ainda sem uso.
