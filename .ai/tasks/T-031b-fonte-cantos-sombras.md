# T-031b — Inter, preços alinhados, cantos, sombras e escala de 4 px

- **Serviço:** Web
- **Depende de:** T-031a
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). O texto passa a usar Inter mesmo sem internet, os
preços ficam alinhados de um cartão para o outro, e cantos e sombras seguem a I-16. A escala de espaçamento de 4 px
fica pronta para a fase I.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Inter Variable vem empacotada pelo build (`@fontsource-variable/inter`, só o subconjunto latin), sem chamada ao Google Fonts.
- [ ] Texto base em 15–16 px; títulos firmes.
- [ ] Todo preço usa números de largura fixa (`tabular-nums`).
- [ ] Cantos de 6–8 px e sombras quase invisíveis, vindos de tokens e aplicados no CSS todo.
- [ ] Escala de espaçamento em tokens (múltiplos de 4 px) definida, sem migrar o CSS antigo.
- [ ] Os testes de página e o teste de tokens da T-031a continuam verdes.

## Testes esperados
- Vitest, tokens como dados: os tokens de canto e de espaçamento existem e são múltiplos de 4 px (cantos de 6–8 px).
- O build não referencia `fonts.googleapis.com`.
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Migrar os espaçamentos do CSS antigo para a escala (fase I, tela a tela).

## Notas / decisões tomadas durante a tarefa
- Dependência nova: `@fontsource-variable/inter`, para ter a fonte versionada no build, sem Google Fonts.
- Mexe no mesmo CSS da T-031d: fazer uma depois da outra.
