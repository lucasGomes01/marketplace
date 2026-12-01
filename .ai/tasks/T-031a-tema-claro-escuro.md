# T-031a — Tema Claro/Escuro com as cores do Achado (bala traçadora)

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec completa em `T-031-identidade-e-sistema-visual.md`). O site passa a ter as cores do Achado em
tokens semânticos com valores para claro e escuro, e um botão no cabeçalho troca o tema. Sempre abre claro na primeira
visita, lembra a escolha e não pisca ao carregar. Ao final, todas as telas já estão nas cores da marca, nos dois temas.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Os tokens de cor viram semânticos (marca, marca ao passar o mouse, texto sobre marca, oferta, fundo, superfície,
      texto, texto secundário, borda, sucesso, perigo, aviso, foco), a partir de petróleo `#0B5C6B`, âmbar `#F5A524`,
      fundo `#F6F7F8`, cartão branco e grafite `#1B1F24`. No escuro, o petróleo fica mais claro até passar no contraste.
- [ ] Todo o CSS usa os tokens novos: nenhuma cor literal fora da definição deles.
- [ ] O tema escuro vale sob um atributo de tema na raiz do documento, não mais por `prefers-color-scheme`.
- [ ] Teste de contraste (tokens como dados): WCAG AA nos dois temas (4,5:1 para texto sobre fundo, superfície e marca;
      3:1 para borda forte, ícone e foco). O âmbar nunca aparece como cor de texto sobre fundo claro.
- [ ] A primeira visita é clara, mesmo com o sistema em escuro.
- [ ] O botão no cabeçalho tem ícone sol/lua, nome acessível fixo e `aria-pressed`, alterna o tema e grava a escolha;
      um novo carregamento começa no tema gravado.
- [ ] Um script curto no `<head>` aplica o tema gravado antes da primeira pintura (sem piscar).
- [ ] A transição de tema dura 150–200 ms e é desligada com `prefers-reduced-motion`.
- [ ] E2E: escolher escuro, recarregar, e o tema já está escuro no primeiro carregamento.

## Testes esperados
- Vitest, app inteiro (render com MSW): primeira visita clara, botão acessível, alternar grava a escolha, novo render escuro.
- Vitest, tokens como dados: contraste AA e nenhuma cor literal fora dos tokens.
- E2E: um teste novo para o tema (precisa do compose com `--profile apps`).
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Fonte, cantos, sombras e espaçamento (T-031b), ícones lucide (T-031c), botão/campo/foco únicos (T-031d), logo e nome (T-031e/f).
- O ícone sol/lua pode ser um SVG simples até a T-031c trocar para lucide.

## Notas / decisões tomadas durante a tarefa
- O PR leva prints claro/escuro de 2–3 telas para o dono aprovar a paleta escura.
