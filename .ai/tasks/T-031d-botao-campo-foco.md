# T-031d — Um botão primário, um secundário, um campo e foco visível

- **Serviço:** Web
- **Depende de:** T-031a
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). Em todas as telas, o que é clicável tem um estilo
só: botão primário, botão secundário e campo de formulário. Quem navega pelo teclado sempre vê onde está.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] As variações de botão existentes ficam reduzidas a primário e secundário (mais tamanhos, se precisar), e todas
      as telas usam esses dois.
- [x] Um estilo único de campo (texto, número, seleção, área de texto), com estado de erro usando o token de perigo.
- [x] Todo elemento interativo (botão, link, campo, botão de tema) mostra o foco com `:focus-visible` e o token de foco.
- [x] Botão desabilitado é visualmente distinto e continua legível.
- [x] Nenhuma tela muda de layout; os testes de página continuam verdes.

## Testes esperados
- Vitest, tokens como dados: o par foco/fundo e o par texto do botão/marca passam em AA, nos dois temas.
- `npm test`, `npm run lint` e `npm run build`.
- O PR leva prints de um formulário (login ou novo anúncio) em claro e escuro, com o foco visível.

## Fora de escopo
- Componentes novos (menus, folhas, avisos rápidos) e layout de formulários (fase I).

## Notas / decisões tomadas durante a tarefa
- Mexe no mesmo CSS da T-031b: fazer uma depois da outra.
- 2026-12-01: `button--ghost` virou `button--secondary` (nome do papel, não do visual); o CSS só tem `--primary`,
  `--secondary` e os tamanhos `--small`, `--large`, `--block`. O "Começar a anunciar" da caixa escura da home, que só
  tinha `button`, passou a ser primário (a regra da caixa escura agora é `.sell-box .button--primary`, mesmo visual).
- Desabilitado: sem `opacity` (apagava o texto); fundo `--surface-muted`, texto `--text-muted`, borda `--border` e
  `cursor: not-allowed`. Contraste 4,5:1 nos dois temas. `.quantity__button` e `.link-button` desabilitados seguem
  o mesmo texto cinza, sem opacidade.
- Campo: o foco era `:focus` com anel de 25% de `--focus` (transparente, não passava 3:1); agora é `:focus-visible`
  com contorno cheio de 2 px em `--focus`. Erro continua na borda `--danger`. Ordenação, filtro de preço e todos os
  formulários já usavam `field__input`; a busca do cabeçalho é a exceção (o foco aparece na caixa de busca inteira).
- Controles especiais mantidos (não são variações do botão): `icon-button`, `quantity__button`, `link-button`,
  `filters__option`, `search__button` e o botão de tema; todos herdam o `:focus-visible` global.
- Testes (tokens como dados, `src/theme/tokens.test.ts`): só primário/secundário no CSS e nas telas (lendo os `.tsx`),
  contraste do texto de cada botão e do desabilitado, borda do secundário 3:1, desabilitado com cores próprias e sem
  opacidade, todo `input`/`select`/`textarea` com `field__input`, erro com `--danger`, nenhum `:focus` fora do link de
  pular e da busca, todo contorno cheio vindo de token de foco, foco 3:1 sobre `--surface-muted`.
- Prints (login e novo anúncio, claro e escuro, foco no campo e no botão) tirados com `vite preview` e a API simulada
  pelo Playwright. No escuro o anel do botão primário tem a cor do próprio botão, mas o afastamento de 2 px o deixa
  separado e visível.
- 2026-12-01: prints de login e novo anúncio, claro/escuro com foco, aprovados pelo agente com a aprovação delegada pelo dono.
