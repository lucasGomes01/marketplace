# T-031f — A marca no site: logo no cabeçalho, kit de ícones e "Achado"

- **Serviço:** Web
- **Depende de:** T-031a, T-031e
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). Quem usa o site vê **Achado**: o logo aprovado no
cabeçalho, nas versões clara e escura conforme o tema, o ícone na aba do navegador e na tela inicial do celular, e
nenhum "Marketplace" em lugar nenhum da tela.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] O cabeçalho mostra o logo aprovado, na versão do tema atual, com nome acessível "Achado".
- [x] Kit de ícones: favicon SVG (versão reduzida) e `.ico`, ícone de iPhone 180 px, manifest com nome "Achado",
      ícones 192/512 e `theme_color`, e `<meta name="theme-color">`.
- [x] Os PNGs e o `.ico` são gerados por script, usando o Playwright do projeto `e2e/`, e ficam versionados.
- [x] Todo "Marketplace" visível vira "Achado": título da página, cabeçalho, rodapé, "Venda no Achado" e
      "Quer vender no Achado?". Os testes que procuram esses textos são atualizados.
- [x] Repositório, namespaces, containers, serviços e o painel do Grafana continuam "Marketplace".
- [x] E2E: o `<title>` contém "Achado". Entra no mesmo spec de tema da T-031a.

## Testes esperados
- Vitest, app inteiro: logo com nome acessível "Achado"; "Achado" no cabeçalho, rodapé, página inicial e
  "Minha conta"; nenhum "Marketplace" visível.
- Vitest, arquivos do kit: o manifest é válido e todo ícone citado nele e no `index.html` existe.
- E2E: título da página.
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Imagem de compartilhamento (1200×630) e qualquer metadado `og:*`: o projeto não é publicado.
- Cabeçalho novo (fase I) e e-mails com a marca (item 13 do mapa).

## Notas / decisões tomadas durante a tarefa
- 2026-12-01: logo em `src/web/src/brand/Logo.tsx` (`<img alt="Achado">` com os SVGs da T-031e, sem alteração). O tema
  vem do `data-theme` da raiz, observado com `useSyncExternalStore` + `MutationObserver` (o botão de tema não mudou).
- **Ressalva no critério 1, para o dono avaliar:** a faixa do cabeçalho é grafite (`--ink`) **nos dois temas**, e a
  palavra petróleo da versão clara some sobre ela (~2,4:1). Por isso o cabeçalho usa sempre a versão para fundo
  escuro; o logo que **troca com o tema** é o do rodapé (fundo `--bg`). Se o cabeçalho ganhar fundo claro no tema
  claro (fase I), basta trocar `background="dark"` por `background="theme"` no `Layout.tsx`.
- Kit em `src/web/public/`: `favicon.svg` (cópia do `achado-icone.svg`), `favicon.ico` (PNGs 16/32/48 dentro do .ico),
  `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` e `manifest.webmanifest`. Os ícones de app põem a
  etiqueta âmbar sobre um quadrado petróleo (a etiqueta sozinha tem pouco contraste sobre fundo claro; ver T-031e).
  `theme_color` e `<meta name="theme-color">` = `#1b1f24`, o grafite do cabeçalho.
- Gerador: `src/web/scripts/generate-icons.mjs`, com o Chromium do Playwright do `e2e/` (via `createRequire`; nada novo
  no `package.json` do web). Rodar de `src/web`: `node scripts/generate-icons.mjs` (precisa de `npm ci` e
  `npx playwright install chromium` no `e2e/`).
- Testes: `src/brand/brand.test.tsx` (app inteiro: logo, rodapé com tema, textos, nenhum "Marketplace" visível),
  `src/brand/kit.test.ts` (arquivos do kit) e "a aba do navegador se chama Achado" em `e2e/tests/tema.spec.ts`.
- Engenharia continua "Marketplace" (repositório, pacotes, containers, Grafana); só o texto visível mudou. As regras
  `.brand__dot` saíram do CSS (o texto deu lugar ao logo); entrou só o tamanho do `.brand__logo`.
- 2026-12-01: o agente aceitou, com a aprovação delegada pelo dono, o logo de fundo escuro fixo no cabeçalho (faixa grafite nos dois temas); o do rodapé segue o tema.
