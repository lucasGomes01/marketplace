# T-031f — A marca no site: logo no cabeçalho, kit de ícones e "Achado"

- **Serviço:** Web
- **Depende de:** T-031a, T-031e
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-031 (spec em `T-031-identidade-e-sistema-visual.md`). Quem usa o site vê **Achado**: o logo aprovado no
cabeçalho, nas versões clara e escura conforme o tema, o ícone na aba do navegador e na tela inicial do celular, e
nenhum "Marketplace" em lugar nenhum da tela.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] O cabeçalho mostra o logo aprovado, na versão do tema atual, com nome acessível "Achado".
- [ ] Kit de ícones: favicon SVG (versão reduzida) e `.ico`, ícone de iPhone 180 px, manifest com nome "Achado",
      ícones 192/512 e `theme_color`, e `<meta name="theme-color">`.
- [ ] Os PNGs e o `.ico` são gerados por script, usando o Playwright do projeto `e2e/`, e ficam versionados.
- [ ] Todo "Marketplace" visível vira "Achado": título da página, cabeçalho, rodapé, "Venda no Achado" e
      "Quer vender no Achado?". Os testes que procuram esses textos são atualizados.
- [ ] Repositório, namespaces, containers, serviços e o painel do Grafana continuam "Marketplace".
- [ ] E2E: o `<title>` contém "Achado". Entra no mesmo spec de tema da T-031a.

## Testes esperados
- Vitest, app inteiro: logo com nome acessível "Achado"; "Achado" no cabeçalho, rodapé, página inicial e
  "Minha conta"; nenhum "Marketplace" visível.
- Vitest, arquivos do kit: o manifest é válido e todo ícone citado nele e no `index.html` existe.
- E2E: título da página.
- `npm test`, `npm run lint` e `npm run build`.

## Fora de escopo
- Imagem de compartilhamento (1200×630) e qualquer metadado `og:*`: o projeto não é publicado.
- Cabeçalho novo (fase I) e e-mails com a marca (item 13 do mapa).
