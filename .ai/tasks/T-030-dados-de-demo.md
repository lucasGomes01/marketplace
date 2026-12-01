# T-030 — Dados de demonstração (`seed-demo`)

- **Serviço:** Infra + Web (script em `demo/`, fotos servidas pelo web)
- **Depende de:** T-028
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Um comando que deixa a vitrine com cara de loja de verdade para os prints: lojas com nome, ~80 produtos reais com
foto e pedidos em vários status, sem os "Carga …" dos testes de carga. Fase A do mapa `.scratch/produto-real/map.md`;
decisões em `.scratch/produto-real/issues/06`.

## Problema (do ponto de vista de quem usa)
Quem abre a vitrine do compose vê produtos chamados "Carga navegação 1792116122025 #19", sem foto, de vendedores
sem nome: o banco é o mesmo dos testes de carga (k6) e do E2E. Nenhum print sai bom assim, e não existe um jeito
reprodutível de chegar a um estado "de loja" — montar à mão leva horas e some na próxima carga.

## Solução (do ponto de vista de quem usa)
Um comando, `demo/seed-demo.sh --reset`, que em poucos minutos zera os 4 bancos e repovoa tudo pela API, como se
pessoas de verdade tivessem usado o site: 5–6 Lojas com nome, ~80 produtos reais com 1–3 fotos em 8–10
Departamentos, e 3–4 compradores com pedidos em cada etapa do envio (e um recusado por falta de estoque). Sem
`--reset`, o mesmo comando completa o que faltar sem duplicar. As contas de demo ficam documentadas para entrar e
fotografar cada tela como comprador ou como vendedor. Depois de uma carga, o mesmo comando volta a vitrine ao estado de demo.

## Histórias de usuário
1. Como dono do projeto, quero um único comando que deixe a vitrine pronta para prints, para não montar dados à mão.
2. Como dono do projeto, quero que o `--reset` apague os dados de carga e de E2E, para que nenhum "Carga …" ou
   conta `@load.test`/`@e2e.test` apareça em print.
3. Como dono do projeto, quero que o reset espere os serviços voltarem sozinho, para rodar o comando e ir embora.
4. Como dono do projeto, quero rodar o comando de novo sem `--reset` e não ver nada duplicado, para poder repetir sem medo.
5. Como dono do projeto, quero que uma execução interrompida no meio seja completada pela próxima, para não ter de resetar por causa de uma falha de rede.
6. Como dono do projeto, quero que o comando diga o que está fazendo (lojas, produtos, pedidos) e termine com um resumo, para saber que deu certo.
7. Como dono do projeto, quero que o comando falhe com mensagem clara se o gateway não responde, para saber que falta subir o compose.
8. Como dono do projeto, quero que os dados venham de um arquivo versionado (`demo/catalogo.json`), para revisar e ajustar o catálogo num diff.
9. Como dono do projeto, quero que esse arquivo já esteja no formato das fases C/D (Departamento › Categoria, especificações tipadas), para que só o carregador mude quando elas chegarem.
10. Como visitante, quero ver produtos reais (nome, descrição, marca, preço, preço "de", condição, garantia, medidas), para que a loja pareça de verdade.
11. Como visitante, quero ver 1–3 fotos em cada produto, para escolher pelo que vejo.
12. Como visitante, quero que todo Departamento do menu tenha produtos, para que nenhum filtro dê vazio no print.
13. Como visitante, quero ver alguns produtos com frete grátis e alguns com desconto, para que os selos apareçam na vitrine.
14. Como visitante, quero ver ao menos um produto esgotado, para que o estado "sem estoque" apareça.
15. Como visitante, quero que as fichas técnicas tenham valores consistentes ("Memória RAM: 8 GB", não "memoria 8gb"), para que a página do produto pareça cuidada.
16. Como comprador de demo, quero entrar com uma conta documentada e ver "Meus pedidos" com pedidos em etapas diferentes, para fotografar a linha do tempo.
17. Como comprador de demo, quero ter ao menos um pedido recusado por falta de estoque, com o motivo, para fotografar esse estado.
18. Como comprador de demo, quero ter pedidos com itens de mais de uma Loja, para que apareçam vários envios no mesmo pedido.
19. Como vendedor de demo, quero entrar com uma conta documentada e ver "Pedidos a despachar" com envios em cada etapa, para fotografar o painel de envio.
20. Como vendedor de demo, quero que minha conta tenha o nome da Loja, para que o nome apareça onde o sistema já mostra o vendedor.
21. Como fotógrafo dos prints, quero que as fotos tenham licença livre e crédito registrado, para divulgar sem problema.
22. Como fotógrafo dos prints, quero que as fotos sejam leves (≈1200 px, WebP), para que a vitrine carregue rápido e o repositório não pese.
23. Como mantenedor, quero que o seed só fale com o gateway, para que eventos, outbox e regras rodem de verdade e o seed sirva também de teste do sistema.
24. Como mantenedor, quero que o único acesso direto ao SQL seja o `DROP DATABASE` do reset, para não acoplar o seed aos esquemas.
25. Como mantenedor, quero que o E2E de checkout continue passando depois do seed, para que os dois convivam no mesmo banco.
26. Como mantenedor, quero que as contas de demo usem domínio de teste e uma senha documentada, para nunca confundir com contas reais.
27. Como mantenedor, quero um teste que garanta que toda foto citada existe e tem crédito, para não divulgar print com imagem quebrada ou sem licença.
28. Como quem roda carga, quero uma linha no `load/README.md` dizendo como voltar ao estado de demo, para lembrar depois de um teste.

## Decisões de implementação
- **Comando:** `demo/seed-demo.sh [--reset]` (bash, como o `load/run.sh`) chama um script **Node** sem dependências
  novas (`fetch` nativo; testes com `node:test`). Endereço do gateway em `GATEWAY_URL` (padrão `http://localhost:5000`),
  como o `e2e/wait-for-stack.mjs`.
- **Reset:** pelo container `sqlserver` do compose (`sqlcmd`), para cada um de UsersDb, CatalogDb, CartDb, OrdersDb:
  derrubar conexões (`SINGLE_USER WITH ROLLBACK IMMEDIATE`) e `DROP DATABASE` se existir. Depois reiniciar
  `users catalog cart orders gateway` (o reinício do gateway também limpa o cache de 5 s da vitrine) e esperar
  `/health/<serviço>` pelo gateway, como o `wait-for-stack`. Os .NET recriam banco e esquema na subida
  (`Database:MigrateOnStartup`); o Orders cria o banco se não existe. Os tópicos do Kafka ficam: os grupos de
  consumo já confirmaram os eventos antigos, então nada é reprocessado.
- **Módulos (fronteiras):**
  - *Carregador* (puro, sem rede): lê `demo/catalogo.json` e devolve o plano — contas, Lojas, payloads de produto no
    formato que o `POST /api/products` aceita **hoje** e os pedidos a montar. Converte Departamento → um dos 14
    códigos de categoria atuais e especificações tipadas → ficha livre (`attributes: [{name, value}]`, número com
    unidade: `"8 GB"`). É o único ponto que muda nas fases C/D.
  - *Cliente da API*: as chamadas do gateway que o front já usa (cadastro, login, ativar vendedor, criar produto,
    listar produtos, carrinho, checkout, pedidos, envios, "Recebi"), com espera do pedido assíncrono (sai de
    `Pending` em até 60 s, como `waitForOrder` do `load/lib.js`).
  - *Executor*: aplica o plano na ordem lojas → produtos → compradores → pedidos → avanço dos envios, conferindo antes de criar.
- **Formato de `demo/catalogo.json`** (alinhado com a semente `catalog-seed/categories.json` da T-029):
  `stores[]` (email, nome da Loja, slug — guardado já para a fase F, ignorado hoje), `buyers[]`,
  `products[]` (loja, `department` e `category` por slug, name, description, brand, sku, condition, price,
  originalPrice, stock, medidas, peso, garantia, freeShipping, `specs` tipados por código de Atributo com
  valor/unidade, `otherSpecs` livres, `photos[]` por nome de arquivo) e `orders[]` (comprador, itens por sku/quantidade
  e o estado final desejado de cada envio). A lista das ~10 Categorias com 5–10 Atributos cada é fechada aqui, junto
  com a T-029 (`issues/03`).
- **Loja hoje:** o Users ainda não tem Loja (vem na fase F, ADR-007). Até lá, o *nome da conta* do vendedor é o nome
  da Loja; o slug fica só no arquivo de dados.
- **Idempotência (sem SQL, só API):** conta → cadastro; se 409 (email existe), login. Vendedor → ativar só se o token
  não tem o papel Seller. Produto → procurar por nome na vitrine e comparar o `sellerId`; existe, pula.
  Pedidos → se o comprador já tem pedidos, pula os dele. Assim uma execução interrompida é completada pela seguinte.
- **Pedido recusado (determinístico):** um produto com 1 unidade; o comprador B coloca no carrinho, o comprador A
  compra a última unidade e espera `Confirmed`, então B finaliza → `Rejected` com o motivo de estoque do Catalog.
- **Etapas do envio:** para cada envio de cada pedido confirmado, o vendedor avança por `PUT /api/shipments/{orderId}/status`
  até o estado pedido (`Picked`, `Packed`, `Shipped`) e, para `Delivered`, o comprador confirma "Recebi". Precisa
  haver pelo menos um envio parado em cada estado (`AwaitingPicking` incluído) e um pedido com 2+ Lojas.
- **Fotos:** WebP ≈1200 px, 1–3 por produto, ~10–15 MB no total, servidas pela pasta pública do web em
  `/demo/fotos/<arquivo>.webp` e gravadas em `imageUrls` como URL relativa (funciona no `vite dev` e no `vite preview`
  do E2E, que repassam `/api` ao gateway). Na fase C saem da pasta pública e passam pelo upload pré-assinado.
- **Créditos:** `demo/creditos.json` com, por arquivo: autor, fonte (Unsplash/Pexels), link da foto e licença.
- **Contas de demo:** domínio `.test` (ex.: `@demo.test`), uma senha única documentada em `demo/README.md`, com a
  lista de Lojas e compradores e o que cada um mostra (qual tem pedido recusado, quem tem envio em cada etapa).
- **Volume:** 5–6 Lojas, ~80 produtos, 8–10 Departamentos (cada um com produtos), 3–4 compradores; alguns produtos
  com `freeShipping`, alguns com `originalPrice` maior que o preço, ao menos um com estoque 0 ao final.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] Dado o compose no ar com dados de carga, quando rodo `demo/seed-demo.sh --reset`, então os 4 bancos
      (UsersDb, CatalogDb, CartDb, OrdersDb) são derrubados, os apps reiniciam e recriam o esquema, e a vitrine
      não tem nenhum produto "Carga …" nem conta `@load.test`.
- [x] Dado o reset, quando a semente termina, então existem 5–6 vendedores com nome de loja e ~80 produtos em
      8–10 departamentos, cada um com 1–3 fotos que abrem no navegador.
- [x] A semente fala só com o gateway (como o front); o único acesso direto ao SQL é o `DROP DATABASE` do reset.
- [x] Os dados vêm de `demo/catalogo.json`, que já traz Departamento › Categoria e especificações tipadas
      (no formato da semente da T-029); o carregador converte para o que a API aceita hoje (14 códigos + ficha livre).
- [x] Existem pedidos em vários status: Confirmed com envio em cada etapa (AwaitingPicking, Picked, Packed, Shipped,
      Delivered), ao menos um pedido com 2+ Lojas e ao menos um Rejected (sem estoque), feitos por 3–4 compradores de demo.
- [x] Rodar sem `--reset` num banco já semeado não duplica nada (idempotente: confere antes de criar), e completa uma
      execução que parou no meio.
- [x] Gateway fora do ar → o comando termina com erro e mensagem dizendo para subir o compose (`--profile apps`).
- [x] Toda foto tem crédito em `demo/creditos.json` (autor, fonte, link, licença Unsplash/Pexels); o total de fotos
      fica em ~10–15 MB (≈1200 px, WebP).
- [x] As contas de demo e a senha delas ficam documentadas em `demo/README.md` (contas de teste, nunca reais).
- [x] `load/README.md` ganha a linha "depois de uma carga, `demo/seed-demo.sh --reset` volta a vitrine ao estado de demo".

## Decisões de teste
- **Bom teste aqui** olha só comportamento externo: o que o carregador devolve para uma entrada, e o que a API do
  gateway mostra depois do seed. Nada de conferir SQL, ordem interna de chamadas ou mocks do cliente HTTP.
- **Seam 1 — integração (principal), confirmado com o humano:** rodar o seed de ponta a ponta contra o compose
  (`--profile apps`) com `--reset` e conferir **só por GETs no gateway**: contagem de vendedores/produtos/Departamentos,
  nenhum "Carga …", toda `imageUrl` responde 200 com `image/webp` pelo web, pedidos por status por comprador, envios
  em cada etapa pelo vendedor, motivo do Rejected; rodar de novo sem `--reset` e conferir que as contagens não mudaram.
  Fica num script próprio (ex.: `npm run test:integration` em `demo/`), porque precisa da stack no ar, como o E2E.
- **Seam 2 — unitário do carregador + integridade dos dados:** `catalogo.json` → plano (Departamento → código atual,
  especificação tipada → par nome/valor com unidade, `otherSpecs` preservados, URL relativa das fotos); e sobre os
  arquivos reais: todo sku único, toda Loja/comprador citado existe, toda foto citada existe na pasta pública e em
  `creditos.json`, nenhuma foto sem uso, total dentro do orçamento, todo Departamento com produtos.
- **E2E:** o `checkout.spec.ts` continua passando depois do seed (ele cria contas próprias; não pode depender de banco vazio).
- **Prior art:** `e2e/wait-for-stack.mjs` (espera pelo gateway), `load/lib.js` (cadastro, vendedor, produto e
  `waitForOrder` pela API), `e2e/tests/checkout.spec.ts` (fluxo vender → comprar → despachar → receber).

## Fora de escopo
- Upload de fotos (fase C) e atributos dinâmicos (fase D/T-029): quando chegarem, só o carregador muda.
- Loja com slug/página pública e Avaliações (fase F), endereços e pagamento (fases G1/G2): o seed ganha esses passos junto com as fases.
- Datas de pedido no passado para o painel do vendedor (fase H): pela API tudo nasce "agora". Fica como névoa no mapa.
- Banco ou stack separados para o k6: decidido que não (reset + seed).
- Prints automáticos e README de divulgação (fase I).
- Rodar o seed no CI (pode vir depois, no job do E2E).

## Notas / decisões tomadas durante a tarefa
- Fotos até a fase C: em `src/web/public/demo/fotos/`, referenciadas por URL relativa no `imageUrls`. Na fase C elas
  passam a ser enviadas pelo upload pré-assinado e saem da pasta pública.
- Baixar as fotos do Unsplash/Pexels é passo do humano (ou com aprovação dele, arquivo a arquivo); o agente comprime e registra os créditos.
  O agente pode montar todo o resto (carregador, executor, testes, `catalogo.json`) antes e pedir as fotos no fim.
- `load/README.md` ganha uma linha: "depois de uma carga, `demo/seed-demo.sh --reset` volta a vitrine ao estado de demo".
- Lembretes vindos dos outros tickets do mapa: Loja precisa de nome + slug (04); fechar as ~10 Categorias com 5–10
  atributos cada junto com a semente da T-029 (03); depois da G, Endereços com CEPs de regiões diferentes e pedidos
  `AwaitingPayment`/`Cancelled`/Tentativa recusada (05).
- 2026-11-29 (`/to-spec`): seams de teste confirmados com o humano (integração pela API + unitário do carregador e
  integridade dos dados). Spec completa; triagem `ready-for-agent`.
- 2026-11-29 (revisão da fase A): o menu do cabeçalho (8 Departamentos) tem produtos em todos, mas a seção
  "Departamentos" e a lista de filtros da `HomePage` mostram os 14 códigos, e 5 ficam vazios (brinquedos, livros,
  automotivo, pet, outros). Decisão do dono: fica para a T-029b, que monta menu e filtros pela API com contagem.
