# T-031d — Um botão primário, um secundário, um campo e foco visível

- **Serviço:** Web
- **Depende de:** T-031a
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). Em todas as telas, o que é clicável tem um estilo
só: botão primário, botão secundário e campo de formulário. Quem navega pelo teclado sempre vê onde está.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] As variações de botão existentes ficam reduzidas a primário e secundário (mais tamanhos, se precisar), e todas
      as telas usam esses dois.
- [ ] Um estilo único de campo (texto, número, seleção, área de texto), com estado de erro usando o token de perigo.
- [ ] Todo elemento interativo (botão, link, campo, botão de tema) mostra o foco com `:focus-visible` e o token de foco.
- [ ] Botão desabilitado é visualmente distinto e continua legível.
- [ ] Nenhuma tela muda de layout; os testes de página continuam verdes.

## Testes esperados
- Vitest, tokens como dados: o par foco/fundo e o par texto do botão/marca passam em AA, nos dois temas.
- `npm test`, `npm run lint` e `npm run build`.
- O PR leva prints de um formulário (login ou novo anúncio) em claro e escuro, com o foco visível.

## Fora de escopo
- Componentes novos (menus, folhas, avisos rápidos) e layout de formulários (fase I).

## Notas / decisões tomadas durante a tarefa
- Mexe no mesmo CSS da T-031b: fazer uma depois da outra.
