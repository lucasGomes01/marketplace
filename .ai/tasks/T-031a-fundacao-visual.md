# T-031a — Fundação visual: tokens, tema claro/escuro, Inter e lucide

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (decisões em `T-031-identidade-e-sistema-visual.md`). As cores da I-16 viram tokens semânticos com
valores próprios para claro e escuro, o site passa a usar Inter e ícones lucide, ganha um estilo único de botão,
campo e foco, e um botão no cabeçalho troca o tema. Nenhuma tela muda de layout.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Tokens semânticos em `index.css` para os dois temas (ex.: `--brand`, `--brand-hover`, `--on-brand`, `--offer`,
      `--bg`, `--surface`, `--text`, `--text-muted`, `--border`, `--success`, `--danger`, `--focus`), a partir de
      petróleo `#0B5C6B`, âmbar `#F5A524`, fundo `#F6F7F8`, cartão branco e grafite `#1B1F24`; no escuro, petróleo clareado.
- [ ] Teste Vitest de contraste: lê os pares texto/fundo dos dois temas e exige WCAG AA (4,5:1 texto; 3:1 borda,
      ícone e foco). Âmbar nunca é usado como cor de texto sobre fundo claro.
- [ ] Cores, cantos (6–8 px), sombras e fonte migradas no CSS todo: nenhuma cor fixa fora da definição dos tokens.
      Escala de espaçamento (`--space-*`, múltiplos de 4 px) definida, sem migrar o CSS antigo.
- [ ] Inter Variable por `@fontsource-variable/inter` (subconjunto latin, sem Google Fonts); preços com `tabular-nums`.
- [ ] `lucide-react` no lugar de `src/components/Icon.tsx` (removido), com o mesmo traço em todos os ícones.
- [ ] Um estilo de botão primário, um de secundário e um de campo; foco visível pelo teclado em todo elemento interativo.
- [ ] Tema Claro/Escuro: a primeira visita é sempre clara (ignora `prefers-color-scheme`); o botão no cabeçalho
      (sol/lua, `aria-label` e `aria-pressed`) alterna e grava no `localStorage`; um script curto no `<head>` aplica
      o tema antes da pintura, sem piscar.
- [ ] Animações de troca curtas (150–200 ms) e desligadas com `prefers-reduced-motion`.
- [ ] E2E: alternar para escuro, recarregar e continuar escuro.

## Testes esperados
Seams da spec (T-031, "Decisões de teste"):
- App inteiro no Vitest (render do app com MSW): primeira visita clara; botão de tema com nome e `aria-pressed`;
  alternar grava e um novo render começa escuro; testes de página existentes verdes depois da troca para lucide.
- Tokens como dados (Vitest lendo o CSS): contraste AA nos dois temas e nenhuma cor literal fora dos tokens.
- E2E (um teste): escolher escuro, recarregar, o tema já está escuro no primeiro carregamento.
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Logo, kit de ícones e troca do nome (T-031b).
- Layout novo de qualquer tela, cabeçalho novo, espaçamentos do CSS antigo (fase I).

## Notas / decisões tomadas durante a tarefa
- Dependências novas: `lucide-react` (um conjunto só de ícones, importa só os usados, substitui 17 ícones à mão) e
  `@fontsource-variable/inter` (fonte versionada no build, sem chamar Google Fonts).
- O PR leva prints claro/escuro de 2–3 telas para o dono aprovar a paleta escura.
