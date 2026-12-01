# T-031b — Marca Achado: logo, kit de ícones e nome visível

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (decisões em `T-031-identidade-e-sistema-visual.md` e `.scratch/produto-real/issues/01`). O site
passa a se chamar **Achado** para quem usa, com o logo da etiqueta com lupa em quatro versões e os ícones de aba e de
tela inicial do celular.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Símbolo desenhado à mão em SVG (etiqueta de preço com lupa no furo) + palavra "achado" em minúsculas, Inter
      SemiBold com letras um pouco mais juntas, **convertida em contornos** (sem depender de fonte instalada).
- [ ] Quatro versões: fundo claro, fundo escuro, uma cor só e ícone reduzido (só a etiqueta com o furo vazado, legível a 16 px).
- [ ] Página de prévia com as 4 versões em 16, 32 e 180 px, **aprovada pelo dono antes de aplicar** no site.
- [ ] Kit: `favicon.svg` + `favicon.ico`, ícone de iPhone 180 px, `manifest.webmanifest` (nome "Achado", ícones
      192/512, `theme_color`) e `<meta name="theme-color">`. PNGs e `.ico` gerados por script (Playwright do `e2e/`), versionados.
- [ ] O cabeçalho usa o logo (versão clara ou escura conforme o tema).
- [ ] Todo "Marketplace" visível vira "Achado": `<title>`, cabeçalho, rodapé, "Venda no Achado",
      "Quer vender no Achado?". Testes que procuram o texto atualizados.
- [ ] E2E: o `<title>` contém "Achado" (sem checar manifest/ícones no E2E; isso é do Vitest).

## Testes esperados
Seams da spec (T-031, "Decisões de teste"):
- App inteiro no Vitest (render do app com MSW): logo com nome acessível "Achado"; "Achado" no cabeçalho, rodapé,
  página inicial e "Minha conta"; nenhum "Marketplace" visível.
- Arquivos do kit (Vitest): manifest válido e todo ícone citado existe.
- E2E (o mesmo teste da T-031a, se ela vier antes; senão um teste próprio): `<title>` contém "Achado".
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Tokens, tema, Inter e lucide (T-031a).
- Imagem de compartilhamento 1200×630 e metadados `og:*` (o projeto não é publicado).
- Renomear repositório, namespaces, containers, painel do Grafana ou serviços.

## Notas / decisões tomadas durante a tarefa
- A palavra vem de um script de uso único com `opentype.js` via `npx` (sem dependência no `package.json`); o SVG
  gerado é versionado e o script fica documentado junto.
- Rascunhos de partida: `.scratch/produto-real/logos.html`. A inclinação de 35° e a lupa não funcionam a 16 px — por
  isso a versão reduzida.
