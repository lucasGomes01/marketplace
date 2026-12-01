# T-031a — Tema Claro/Escuro com as cores do Achado (bala traçadora)

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec completa em `T-031-identidade-e-sistema-visual.md`). O site passa a ter as cores do Achado em
tokens semânticos com valores para claro e escuro, e um botão no cabeçalho troca o tema. Sempre abre claro na primeira
visita, lembra a escolha e não pisca ao carregar. Ao final, todas as telas já estão nas cores da marca, nos dois temas.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] Os tokens de cor viram semânticos (marca, marca ao passar o mouse, texto sobre marca, oferta, fundo, superfície,
      texto, texto secundário, borda, sucesso, perigo, aviso, foco), a partir de petróleo `#0B5C6B`, âmbar `#F5A524`,
      fundo `#F6F7F8`, cartão branco e grafite `#1B1F24`. No escuro, o petróleo fica mais claro até passar no contraste.
- [x] Todo o CSS usa os tokens novos: nenhuma cor literal fora da definição deles.
- [x] O tema escuro vale sob um atributo de tema na raiz do documento, não mais por `prefers-color-scheme`.
- [x] Teste de contraste (tokens como dados): WCAG AA nos dois temas (4,5:1 para texto sobre fundo, superfície e marca;
      3:1 para borda forte, ícone e foco). O âmbar nunca aparece como cor de texto sobre fundo claro.
- [x] A primeira visita é clara, mesmo com o sistema em escuro.
- [x] O botão no cabeçalho tem ícone sol/lua, nome acessível fixo e `aria-pressed`, alterna o tema e grava a escolha;
      um novo carregamento começa no tema gravado.
- [x] Um script curto no `<head>` aplica o tema gravado antes da primeira pintura (sem piscar).
- [x] A transição de tema dura 150–200 ms e é desligada com `prefers-reduced-motion`.
- [x] E2E: escolher escuro, recarregar, e o tema já está escuro no primeiro carregamento.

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
- 2026-12-01 (implementação):
  - Tokens em `src/index.css`: claro em `:root`, escuro em `:root[data-theme='dark']`. Nomes: `brand`, `brand-hover`,
    `brand-soft`, `on-brand`, `offer`, `on-offer`, `bg`, `surface`, `surface-muted`, `surface-hover`, `text`,
    `text-muted`, `border`, `border-strong`, `success(-soft)`, `danger(-soft)`, `warning(-soft)`, `focus`, mais os da
    faixa grafite (`ink`, `on-ink`, `on-ink-muted`, `ink-hover`, `ink-border`, `brand-on-ink`) e `image-bg` (quadro
    da foto fica branco nos dois temas). `--primary`/`--accent` sumiram. Petróleo do escuro: `#4FB8C9`.
  - `border-strong` do claro escureceu (`#C9CDD3` → `#7F8790`) para passar 3:1; as bordas dos campos ficam mais visíveis.
  - O âmbar entra como fundo do selo "% OFF" (cartão e página do produto) e do contador do carrinho, sempre com texto grafite.
  - Tema: `src/theme/theme.ts` (chave `theme` no `localStorage`, valores `light`/`dark`) e `ThemeToggle` no cabeçalho
    (nome "Tema escuro", `aria-pressed`). O script do `<head>` usa a mesma chave; `headScript.test.ts` roda o script
    isolado. Transição: `--theme-transition: 180ms` em `background-color`, `border-color` e `color` de todo elemento,
    0 ms com `prefers-reduced-motion`.
  - `tokens.test.ts` lê o CSS com `fs` (o Vitest esvazia imports `.css`, até com `?raw`).
  - E2E `e2e/tests/tema.spec.ts`: não depende do backend (só o cabeçalho), roda com o `vite preview` do config mesmo
    sem o compose. Confere o tema no `readystatechange` "interactive", antes do módulo do app rodar.
  - Dependências novas: nenhuma nesta fatia. Como a T-031c (lucide) entrou antes do merge, o botão já usa
    `SunIcon`/`MoonIcon` do `lucide-react` em vez do SVG à mão.
- 2026-12-01: paleta escura aprovada por prints claro/escuro (home, entrar, cadastro); o dono delegou essa aprovação ao agente.
