# T-031 — Identidade "Achado" e sistema visual (fundação)

- **Serviço:** Web
- **Depende de:** T-028
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Fase B do mapa `.scratch/produto-real/map.md`: dar ao site a marca **Achado** e a base do sistema visual da I-16
(logo, tokens, Inter, lucide, tema claro/escuro com botão), para que os prints de hoje já saiam com cara de produto.
Só a fundação: as telas atuais mudam **pela troca dos tokens**, sem layout novo. Decisões em
`.scratch/produto-real/issues/01-nome-e-logo.md` (seções "Answer" e "Fase B").

Dividida em T-031a–f (fatias verticais, uma por PR com base `release/achado`; ver `BACKLOG.md` para as dependências).

## Problema (do ponto de vista de quem usa)
Quem abre o site vê um produto sem nome ("Marketplace"), com azul genérico, fonte do sistema e ícones desenhados à mão
de traços diferentes: parece um painel técnico, não uma loja. O tema escuro só aparece se o sistema estiver escuro, sem
como escolher, e muda o print conforme a máquina de quem tira. Não há logo nem ícone de aba. Nada disso dá para divulgar.

## Solução (do ponto de vista de quem usa)
O site passa a se chamar **Achado**, com o logo da etiqueta com lupa no cabeçalho e na aba do navegador, as cores da
marca (azul-petróleo, âmbar nos selos de oferta), a fonte Inter e um conjunto único de ícones. Toda tela existente
herda esse visual sem mudar de lugar nada. Um botão de sol/lua no cabeçalho troca entre claro e escuro; o site sempre
abre claro na primeira visita e lembra a escolha, sem piscar ao carregar. Os dois temas têm contraste legível.

## Histórias de usuário
1. Como visitante, quero ver o nome "Achado" e o logo no cabeçalho, para saber em que loja estou.
2. Como visitante, quero ver o ícone do Achado na aba do navegador, para achar a aba entre outras.
3. Como visitante, quero que o título da aba diga "Achado", para reconhecer o site no histórico e nos favoritos.
4. Como visitante no celular, quero adicionar o Achado à tela inicial com o ícone e o nome certos, para voltar com um toque.
5. Como visitante, quero que o site abra no tema claro na primeira visita, para ver a loja como ela foi pensada.
6. Como visitante, quero um botão no cabeçalho para trocar entre claro e escuro, para escolher o que é mais confortável.
7. Como visitante, quero que o site lembre o tema que escolhi, para não precisar trocar a cada visita.
8. Como visitante que escolheu o escuro, quero que a página já abra escura, sem um clarão antes, para não cansar a vista.
9. Como visitante, quero ler todo texto com bom contraste nos dois temas, para não forçar a vista.
10. Como visitante, quero que os preços fiquem alinhados de um cartão para o outro, para comparar valores de relance.
11. Como visitante, quero que os selos de oferta e "% OFF" chamem atenção em âmbar, para notar promoções.
12. Como visitante, quero que "Frete grátis" e sucesso apareçam em verde e erros em vermelho, para entender o aviso sem ler tudo.
13. Como visitante, quero ícones com o mesmo traço em todo o site, para que a loja pareça cuidada.
14. Como visitante, quero um único estilo de botão principal, de botão secundário e de campo em todas as telas, para saber o que é clicável.
15. Como pessoa que navega pelo teclado, quero ver o foco em todo botão, link e campo, para saber onde estou.
16. Como pessoa que usa leitor de tela, quero que o botão de tema diga o que faz e se está ativo, para trocar o tema sem ver o ícone.
17. Como pessoa que usa leitor de tela, quero que o logo seja lido como "Achado", para saber o nome do site.
18. Como pessoa que pediu menos movimento no sistema, quero que a troca de tema não anime, para não me incomodar.
19. Como visitante, quero que o texto use a fonte Inter mesmo sem internet para o Google Fonts, para que o site fique igual em qualquer máquina.
20. Como vendedor, quero ver "Venda no Achado" e "Quer vender no Achado?", para entender onde estou anunciando.
21. Como visitante, quero que o rodapé diga "Achado", para que nenhum "Marketplace" apareça.
22. Como dono do projeto, quero aprovar o logo numa página com as quatro versões em 16, 32 e 180 px antes de ele ir para o site, para não divulgar um logo ruim.
23. Como dono do projeto, quero uma versão reduzida do símbolo que funcione a 16 px, para o favicon não virar um borrão.
24. Como dono do projeto, quero o logo em versões para fundo claro, fundo escuro e uma cor só, para usá-lo em qualquer lugar (README, prints).
25. Como dono do projeto, quero que a palavra "achado" do logo não dependa de fonte instalada, para o SVG abrir igual em qualquer lugar.
26. Como dono do projeto, quero aprovar a paleta escura por prints claro/escuro no PR, para julgar o resultado e não só os números.
27. Como dono do projeto, quero que repositório, containers, namespaces e o painel do Grafana continuem "Marketplace", para não mexer na engenharia por causa da marca.
28. Como mantenedor, quero que toda cor venha de um token semântico, para mudar a paleta num lugar só.
29. Como mantenedor, quero um teste que reprove contraste abaixo de AA em qualquer tema, para que uma cor nova não estrague a leitura sem ninguém notar.
30. Como mantenedor, quero um teste que reprove cor fixa fora dos tokens, para a paleta não se espalhar de novo.
31. Como mantenedor, quero uma escala de espaçamento de 4 px já definida, para a fase I redesenhar as telas com ela.
32. Como mantenedor, quero que os PNGs e o `.ico` do kit sejam gerados por script, para refazê-los quando o logo mudar.
33. Como mantenedor, quero que os testes de tela existentes continuem verdes depois da troca de ícones e textos, para saber que nada quebrou.

## Decisões de implementação
- **Fronteira com a fase I:** cabeçalho novo (faixa petróleo, busca larga, "Departamentos ▾"), telas redesenhadas,
  esqueletos, estados vazios, espaçamentos do CSS antigo e prints reproduzíveis são da I. Na B o cabeçalho só troca
  logo e cores e ganha o botão de tema.
- **Tokens:** semânticos, não de cor crua — marca (`brand`, `brand-hover`, `on-brand`), oferta (âmbar), fundo,
  superfície, texto, texto secundário, borda, sucesso, perigo, aviso, foco — com um conjunto para claro e outro para
  escuro. Base: petróleo `#0B5C6B`, âmbar `#F5A524`, fundo `#F6F7F8`, cartão branco, grafite `#1B1F24`; no escuro,
  petróleo clareado até passar no contraste. Âmbar só como fundo de selo ou no símbolo, nunca como cor de texto sobre fundo claro.
- **Migração do CSS:** cores, cantos (6–8 px), sombras (quase invisíveis) e fonte migram no CSS todo. A escala de
  espaçamento (múltiplos de 4 px) é definida como token, mas o CSS antigo só passa a usá-la tela a tela na fase I.
- **Tema:** dois estados, Claro e Escuro. Fonte da verdade: um atributo de tema no elemento raiz do documento; os
  tokens do escuro valem sob esse atributo (não mais sob `prefers-color-scheme`). Escolha gravada no `localStorage`;
  sem escolha gravada → claro. Um script curto e síncrono no `<head>` lê o `localStorage` e põe o atributo antes da
  primeira pintura. No React, um módulo pequeno de tema (ler, gravar, alternar) é usado pelo botão do cabeçalho.
- **Botão de tema:** no cabeçalho, ícone sol/lua, nome acessível fixo ("Tema escuro") com `aria-pressed` indicando
  se o escuro está ativo. Transições de 150–200 ms, desligadas com `prefers-reduced-motion`.
- **Fonte:** Inter Variable pela dependência `@fontsource-variable/inter` (só o subconjunto latin), empacotada pelo
  Vite, sem Google Fonts. Preços com `font-variant-numeric: tabular-nums`. Texto em 15–16 px.
- **Ícones:** dependência `lucide-react`, importando só os ícones usados; o componente de ícones feito à mão é removido.
  Todos com o mesmo traço. Ícones decorativos ficam escondidos do leitor de tela; botões só de ícone têm nome acessível.
- **Componentes base:** uma regra para botão primário, uma para secundário e uma para campo de formulário, aplicadas
  nas telas existentes trocando classes; foco visível (`:focus-visible`) com o token de foco em todo elemento interativo.
- **Logo:** símbolo (etiqueta de preço com lupa no furo) desenhado à mão em SVG; a palavra "achado" (minúsculas,
  Inter SemiBold, tracking um pouco negativo) é convertida em contornos por um script de uso único com `opentype.js`
  via `npx` (sem entrar no `package.json`). Quatro versões: fundo claro, fundo escuro, uma cor só, ícone reduzido
  (só a etiqueta com o furo vazado). Uma página de prévia mostra as quatro em 16/32/180 px; o dono aprova antes de aplicar.
- **Kit de ícones:** favicon SVG (versão reduzida) + `.ico`, ícone de iPhone 180 px, manifest com nome "Achado",
  ícones 192/512 e `theme_color`, e `<meta name="theme-color">`. PNGs e `.ico` gerados por script que usa o
  Playwright já presente no projeto `e2e/`; os arquivos gerados são versionados.
- **Sem imagem de compartilhamento** (1200×630) nem metadados `og:*`: o projeto não é publicado.
- **Nome visível:** todo "Marketplace" que o usuário vê vira "Achado" (título da página, cabeçalho, rodapé, faixa
  "Venda no Achado", chamada "Quer vender no Achado?"). Nomes de engenharia não mudam.
- **Sem ADR:** decisões fáceis de desfazer; as duas dependências novas ficam justificadas nas notas da T-031a.

## Decisões de teste
- **Bom teste aqui** olha o que a pessoa vê e faz: papel e nome acessível dos elementos, texto na tela, atributo de
  tema no documento e o que fica guardado entre visitas. Nada de conferir classe CSS, estrutura do SVG do ícone ou
  chamada interna do módulo de tema.
- **Seam 1 — app inteiro no Vitest (principal, já existe):** o helper que renderiza o app com a API falsa (MSW), o
  mesmo dos testes de página. Cobre: primeira visita clara; botão de tema com nome e `aria-pressed`; alternar grava a
  escolha e um novo render já começa escuro; logo com nome acessível "Achado"; "Achado" no cabeçalho, rodapé, página
  inicial e "Minha conta"; nenhum "Marketplace" visível. Os testes de página atuais devem continuar verdes depois da
  troca para lucide (eles buscam por papel e nome).
- **Seam 2 — tokens como dados (novo, um arquivo de teste):** o Vitest lê o CSS, extrai os tokens dos dois temas e
  exige WCAG AA (4,5:1 texto sobre fundo/superfície, inclusive texto sobre marca; 3:1 borda forte, ícone e foco);
  reprova cor literal fora da definição dos tokens. É o único jeito de testar contraste, porque o jsdom não calcula
  CSS. Junto, uma checagem de arquivos do kit: manifest válido e todo ícone citado existe.
- **Seam 3 — E2E Playwright (um teste só, no projeto `e2e/` existente):** escolher escuro, recarregar de verdade e
  conferir que o atributo de tema já está escuro no primeiro carregamento (prova o script do `<head>`) e que o
  `<title>` contém "Achado". Precisa do compose com `--profile apps`, como o checkout.
- **Fora dos testes automáticos:** o desenho do logo (aprovado na página de prévia) e a paleta escura (aprovada por
  prints claro/escuro de 2–3 telas no PR). Sem comparação de prints (`toHaveScreenshot`) nesta fase.
- **Prior art:** testes de página com o render do app e MSW (`HomePage.test.tsx`, `AccountPage.test.tsx`),
  `e2e/tests/checkout.spec.ts` e `e2e/playwright.config.ts`.

## Fora de escopo
- Cabeçalho novo, página inicial, cartão e página de produto redesenhados, esqueletos, estados vazios, 404 com busca (fase I).
- Migrar os espaçamentos do CSS antigo para a escala de 4 px (fase I, tela a tela).
- Comparação automática de prints (`toHaveScreenshot`) e prints/capa do README (fase I).
- Imagem de compartilhamento (genérica ou por produto) e qualquer metadado `og:*`.
- Terceiro estado "Sistema" no tema.
- Renomear repositório, namespaces .NET, containers, serviços ou o painel do Grafana.
- E-mails com a marca (ainda não existem; item 13 do mapa).

## Notas / decisões tomadas durante a tarefa
- 2026-12-01 (`/grill-with-docs`): decisões da fase B fechadas com o dono (ver issue 01, seção "Fase B").
- 2026-12-01 (`/to-spec`): seams de teste confirmados com o dono — app inteiro no Vitest (principal), tokens como
  dados (contraste + cor fixa + arquivos do kit) e um único E2E (tema persiste sem piscar + título). Spec completa;
  triagem `ready-for-agent`.
- 2026-12-01 (revisão de código da fase B, branch `fix/T-031-review`): identificadores e títulos de teste em inglês
  (prop `fundo` do `Logo` → `background`; geradores renomeados para `scripts/generate-logo.mjs` e
  `scripts/generate-icons.mjs`; `marca.test.tsx` → `brand.test.tsx`); testes de preço e de marca olham o que a pessoa
  vê (sem conferir classe, nome de arquivo nem grep no código); transições do botão e do cartão usam
  `--theme-transition` e somem com `prefers-reduced-motion` (teste reprova tempo literal); sombras do escuro baixadas
  para opacidade 0,16–0,24 e testadas nos dois temas (limites justificados no `tokens.test.ts`); um só hook
  `useTheme` (em `theme.ts`) para botão e logo, sem aplicar o tema duas vezes; largura/altura do logo vêm do
  `logoSize.ts` emitido pelo gerador (teste confere com o `viewBox`); `sizes` do `.ico` = `16x16 32x32 48x48`.
