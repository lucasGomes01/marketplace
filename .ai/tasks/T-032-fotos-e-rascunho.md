# T-032 — Fotos do produto e Rascunho (fase C)

- **Serviço:** Catalog + Gateway + Web + Infra
- **Depende de:** T-030, T-031
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Fase C do mapa `.scratch/produto-real/map.md`: o Seller envia **Fotos** de verdade para os seus produtos, a vitrine
mostra tamanhos leves e sem metadados pessoais, e todo Product passa a nascer **Rascunho** e só vai à venda quando é
**Publicado**. Decisões em `.scratch/produto-real/issues/02-armazenamento-imagens.md` ("Answer" e "Fase C") e na
ADR-009. Termos do glossário: Product, Rascunho, Publicado, Foto, Capa, Variação de foto.

Dividida em T-032a–f (fatias verticais, uma por PR com base `release/achado`; ver `BACKLOG.md` para as dependências).

## Problema (do ponto de vista de quem usa)
O Seller não consegue enviar foto: o formulário pede um endereço de imagem digitado, que quase ninguém tem. Se ele
quiser preparar o anúncio com calma, não pode, porque o produto vai para a vitrine no instante em que é criado,
incompleto e sem foto. O comprador vê cartões sem imagem ou imagens pesadas no tamanho original. As fotos de demo
moram na pasta pública do site, um atalho que nenhuma loja de verdade usa. Uma foto de celular enviada como está
também levaria junto o GPS da casa do vendedor.

## Solução (do ponto de vista de quem usa)
Ao criar um produto, o Seller ganha um **Rascunho** que só ele vê. Na tela de Fotos ele envia até 8 Fotos direto do
computador ou do celular, escolhe qual é a Capa, remove as que não quer e, quando há pelo menos uma Foto, clica em
**Publicar**. Daí em diante o produto aparece na vitrine com a Capa no cartão e uma galeria na página do produto,
sempre em tamanhos leves e sem metadados pessoais. Um Rascunho errado pode ser descartado. Se o Seller fechar a aba
no meio, os seus Rascunhos esperam por ele numa lista "Seus rascunhos". Os dados de demo, a carga e os testes de ponta
a ponta passam a enviar Fotos pelo mesmo caminho que o Seller.

## Histórias de usuário
1. Como Seller, quero que um produto novo nasça como Rascunho, para preparar o anúncio sem que ele apareça incompleto na vitrine.
2. Como Seller, quero ser levado à tela de Fotos logo depois de criar o produto, para continuar o anúncio sem procurar onde.
3. Como Seller, quero escolher fotos do meu computador ou celular, para não precisar hospedá-las em outro lugar.
4. Como Seller, quero enviar várias fotos de uma vez, para não repetir o processo foto a foto.
5. Como Seller, quero ver o andamento de cada envio, para saber se ainda está subindo ou se já terminou.
6. Como Seller, quero ver a miniatura de cada Foto enviada, para conferir se mandei a certa.
7. Como Seller, quero enviar até 8 Fotos por produto, para mostrar o item de vários ângulos.
8. Como Seller, quero ser avisado quando já tenho 8 Fotos, para não tentar enviar uma nona sem entender por que falha.
9. Como Seller, quero ser avisado na hora se o arquivo não é JPEG, PNG ou WebP, para trocar por um formato aceito.
10. Como Seller, quero ser avisado se a foto passa de 10 MB, para reduzir antes de reenviar.
11. Como Seller, quero ser avisado se a foto é menor que 600×600, para não publicar uma imagem borrada.
12. Como Seller, quero que mandar a mesma foto duas vezes não crie duas Fotos iguais, para a galeria não ficar repetida.
13. Como Seller, quero remover uma Foto do Rascunho, para tirar a que ficou ruim.
14. Como Seller, quero escolher qual Foto é a Capa, para que o cartão da vitrine mostre a melhor imagem.
15. Como Seller, quero que a primeira Foto enviada vire a Capa sozinha, para não precisar escolher quando só há uma.
16. Como Seller, quero que o botão Publicar só funcione com pelo menos uma Foto, para não vender produto sem imagem.
17. Como Seller, quero publicar o Rascunho com um clique, para colocá-lo à venda quando estiver pronto.
18. Como Seller, quero ver o produto publicado logo depois de publicar, para conferir como o comprador o vê.
19. Como Seller, quero descartar um Rascunho que criei errado, para recomeçar sem deixar lixo.
20. Como Seller, quero que descartar um Rascunho apague também as Fotos dele, para nada meu ficar guardado sem uso.
21. Como Seller, quero ver a lista "Seus rascunhos" na página de vender, para retomar um anúncio que deixei pela metade.
22. Como Seller, quero que ninguém além de mim veja os meus Rascunhos, nem pelo endereço direto, para preparar o anúncio em paz.
23. Como Seller, quero que a localização e os dados da câmera das minhas fotos não sejam publicados, para não expor onde moro.
24. Como Seller, quero que o envio não dependa de colar endereço de imagem, para anunciar mesmo sem saber o que é uma URL.
25. Como comprador, quero ver a Capa no cartão de cada produto da vitrine, para reconhecer o item de relance.
26. Como comprador, quero que as imagens da vitrine sejam leves, para a página abrir rápido no celular.
27. Como comprador, quero ver todas as Fotos do produto numa galeria na página dele, para examinar o item antes de comprar.
28. Como comprador, quero ver uma Foto ampliada, para conferir detalhes.
29. Como comprador, quero miniaturas para trocar a Foto da galeria, para ir direto ao ângulo que me interessa.
30. Como comprador, nunca quero ver um Rascunho na vitrine, na busca ou num link, para não tentar comprar algo que não está à venda.
31. Como comprador, quero que um Rascunho não possa ir para o meu carrinho, para não chegar ao checkout com um item que não existe à venda.
32. Como comprador, quero que um pedido com Rascunho seja recusado na reserva de estoque, para nunca pagar por algo que não está à venda.
33. Como comprador, quero que as imagens continuem abrindo rápido numa segunda visita, para não baixar tudo de novo.
34. Como dono do projeto, quero que os dados de demo enviem as Fotos pelo mesmo fluxo do Seller, para os prints mostrarem o caminho real.
35. Como dono do projeto, quero que a pasta pública de fotos de demo saia do site, para que as imagens venham do armazenamento de objetos, como numa loja de verdade.
36. Como dono do projeto, quero que o teste de carga de compra continue rodando com produtos que têm Foto, para medir a vitrine como ela é.
37. Como dono do projeto, quero ver o armazenamento de objetos subir junto com o compose, para não ter passo manual.
38. Como dono do projeto, quero que ninguém use o serviço de imagens como redimensionador grátis da internet, para não pagar a conta de estranhos se um dia for para a nuvem.
39. Como dono do projeto, quero que o bucket seja privado, para que ninguém baixe os originais com metadados.
40. Como dono do projeto, quero que ir para a nuvem (Cloudflare R2) seja só trocar configuração, para não reescrever o upload.
41. Como mantenedor, quero que um envio abandonado no meio suma sozinho, para o armazenamento não acumular lixo.
42. Como mantenedor, quero que a Foto nunca mude depois de enviada, para poder guardar as imagens em cache para sempre.
43. Como mantenedor, quero que os segredos do armazenamento e do serviço de imagens fiquem no `.env`, para nunca irem ao repositório.
44. Como mantenedor, quero testes de integração com o armazenamento de verdade, para não confiar num fake de S3 que se comporta diferente.

## Decisões de implementação
- **Ciclo de vida do Product:** novo `ProductStatus` com `Draft` e `Published`. `Product.Create` sempre cria `Draft`.
  `Product.Publish(clock)` confere as invariantes "de venda" e só vai de `Draft` para `Published`; não há volta
  (`Paused` é da fase E). Hoje a invariante de venda é **≥ 1 Foto**. Os Atributos obrigatórios da T-029 entram no
  mesmo `Publish`, não no `Create` (anotar na T-029).
- **Fotos no agregado:** o Product guarda a lista ordenada de Fotos (até 8), cada uma com `Id`, chave no storage,
  hash, largura e altura. A Capa é a de posição 0. As operações `AddPhoto` (idempotente pelo hash), `RemovePhoto` e
  `MakeCover` só valem em `Draft`. Persistência numa tabela `ProductImages` (`Id`, `ProductId`, `Key`, `Hash`,
  `Position`, `Width`, `Height`, `CreatedAt`), com o par `ProductId` + `Hash` único.
- **Visibilidade do Rascunho:** `GET /products` lista só `Published`. `GET /products/{id}` de um `Draft` devolve 404
  para quem não é o dono, inclusive sem token. Por isso o Cart, que consulta o Catalog sem o token do comprador, já
  recusa o item. A reserva de estoque do `order.placed` trata `Draft` como indisponível e publica `stock.rejected`,
  sem contrato novo de evento.
- **API do Catalog** (todas do dono e com papel `Seller`, salvo a leitura):
  - `POST /products`: igual a hoje, mas sem `imageUrls` e devolvendo o produto em `Draft`.
  - `POST /products/{id}/publish` → 200 com o produto; 409 se não está em `Draft`; 422 (problem details) se falta Foto.
  - `DELETE /products/{id}` → 204, só em `Draft` (409 se `Published`), apagando as Fotos no storage.
  - `GET /products/mine?status=draft` → os produtos do Seller autenticado naquele status. É o embrião do "Meus anúncios" da E.
  - `POST /products/{id}/photos/uploads` `{ contentType, size }` → `{ uploadId, uploadUrl }`. Recusa já aqui tipo fora
    de `image/jpeg|png|webp`, tamanho acima de 10 MB, produto com 8 Fotos e produto que não está em `Draft`.
  - `POST /products/{id}/photos` `{ uploadId }` confirma o envio. Faz HEAD (existe, tamanho, tipo), lê dimensões
    (≥ 600×600), calcula o hash, copia de `tmp/` para a chave final, apaga o `tmp` e devolve a Foto. Qualquer recusa
    apaga o `tmp` e devolve 422. A mesma foto (mesmo hash) devolve a Foto já existente. O limite de 8 é conferido de novo aqui.
  - `DELETE /products/{id}/photos/{photoId}` → 204, apaga o objeto na hora.
  - `POST /products/{id}/photos/{photoId}/cover` → 200, a Foto vai para a posição 0.
- **Contrato da resposta:** `imageUrls` sai, e entra `images` (ordem = posição, a primeira é a Capa):

  ```jsonc
  "images": [{ "id": "…", "width": 1600, "height": 1200,
               "urls": { "thumb": "/img/…", "card": "/img/…", "large": "/img/…" } }]
  ```
  As Variações de foto são fixas: `thumb` 160 px, `card` 400 px, `large` 1200 px, todas `rs:fit` com formato
  automático (webp/avif). As URLs são **caminhos relativos** do Gateway, assinados com HMAC pela chave/sal do imgproxy
  e sem validade (determinísticos), para o cache da vitrine no Gateway continuar valendo.
- **Storage** (ADR-009): SeaweedFS com API S3, bucket privado `media`. Chaves: `tmp/{productId}/{uploadId}` para o PUT
  e `products/{productId}/{hash}.{ext}` como chave final imutável (prefixo por dono, deixando espaço para `stores/` na F).
  O Catalog usa `AWSSDK.S3` atrás de uma porta da camada de aplicação (assinar PUT, HEAD, ler, copiar, apagar), com
  **dois clientes**: um no endereço interno (`Storage:ServiceUrl`), que conversa com o storage, e outro no público
  (`Storage:PublicUrl`), que **só assina**. Os dois usam `ForcePathStyle`. O padrão a seguir, provado no protótipo:

  ```csharp
  // do protótipo 02: um cliente fala com o storage, o outro só assina para o host que o navegador enxerga
  var s3     = Client(cfg["Storage:ServiceUrl"]);  // http://seaweedfs:8333
  var signer = Client(cfg["Storage:PublicUrl"]);   // http://localhost:8333
  signer.GetPreSignedURL(new() { Verb = HttpVerb.PUT, ContentType = contentType, Expires = now + 10min, ... });
  ```
- **O PUT pré-assinado não limita tamanho** (provado no protótipo). Por isso tamanho e tipo são conferidos de novo na
  confirmação. O `Content-Type` fica preso na assinatura (um tipo diferente dá 403).
- **Dimensões:** leitor de cabeçalho próprio (JPEG SOFn, PNG IHDR, WebP VP8/VP8L/VP8X), sem dependência. Era
  `SixLabors.ImageSharp` 4.1.4, mas as versões sem alerta (3.2+ e 4.x) exigem chave de licença em build Release;
  trocado por decisão do dono em 2026-12-02 (ADR-009, "Revisão").
- **imgproxy:** lê do S3 (`IMGPROXY_USE_S3`), com `IMGPROXY_STRIP_METADATA=true`, URLs só assinadas (`/insecure` dá
  403) e limite de resolução de origem. Fica sem porta exposta, atrás do Gateway.
- **Gateway:** nova rota `/img/**` → imgproxy, com `Cache-Control: public, max-age=31536000, immutable`. O PUT do
  navegador vai **direto** ao storage (a assinatura amarra o host) e não passa pelo Gateway.
- **Compose:** entram `seaweedfs`, `imgproxy` e `media-init`. O `media-init` cria o bucket, o CORS (origens do web
  em dev e no preview do E2E) e a regra de ciclo de vida que apaga `tmp/` em 1 dia, e depois sai `Exited (0)`, como o
  `kafka-init`. As credenciais S3 e a chave/sal do imgproxy vão para o `.env`, com valores de dev no `.env.example`.
  CLAUDE.md (containers que devem existir, portas) e `context/architecture.md` são atualizados.
- **Migração:** a coluna `ImageUrls` cai e entra `ProductImages`, **sem migrar dados** (o `seed-demo --reset` recria
  tudo). Os produtos que já existem recebem `Published`.
- **Web:**
  - O formulário de anúncio perde o campo de URL de imagem e, ao salvar, leva a `/vender/{id}/fotos`.
  - A tela de Fotos envia várias de uma vez (pedir URL → PUT com o `Content-Type` → confirmar), mostra o andamento e
    os erros por arquivo, as miniaturas, remover, tornar Capa e o Publicar (desligado sem Foto). Também tem Descartar
    rascunho, com confirmação.
  - A lista "Seus rascunhos" fica na página de vender.
  - O cartão da vitrine usa `card`; a página do produto tem uma galeria com `large` e miniaturas `thumb`.
- **Clientes que criam produtos:**
  - **Seed de demo:** sobe cada Foto pelo fluxo real e publica. A pasta pública de fotos de demo sai do web, e as fotos
    WebP e os créditos passam a ficar só no `demo/`.
  - **k6 (`compra`):** no setup, cria, sobe uma imagem pequena e publica. Como roda dentro da rede do Docker, faz o PUT
    em `seaweedfs:8333` forçando o header `Host` com o host público da assinatura. Plano B: reaproveitar uma Foto
    enviada por um passo no host antes do `docker run`.
  - **E2E:** os testes que criam produtos sobem uma Foto e publicam.
- **Fatias** (redivididas no `/to-tickets` em *expand → contract*, para nenhuma fatia quebrar os clientes antes da hora):
  - **T-032a, uma Foto de ponta a ponta (expand):** compose (`seaweedfs`, `imgproxy`, `media-init`), os dois
    endpoints de upload, `ProductImages`, `images` **ao lado** do `imageUrls`, `/img/**` e Capa no cartão, com o E2E
    sem GPS. Sem status ainda, então seed, k6 e E2E não mudam.
  - **T-032b, Rascunho e Publicar** (depende da a): status, `publish` (≥ 1 Foto), Rascunho invisível e recusado no
    Cart e na reserva, tela formulário → Fotos → Publicar. Seed, k6 (`Host` forçado) e E2E passam a criar → Foto →
    publicar no mesmo PR.
  - **T-032c, regras das Fotos** (depende da b): limites apagando o `tmp`, Foto repetida, remover, tornar Capa, tela
    com várias de uma vez e erro por arquivo.
  - **T-032d, descartar e "Seus rascunhos"** (depende da b): `DELETE` só em Rascunho e `GET /products/mine`.
  - **T-032e, galeria** (depende da a; em paralelo com b–d): `large` + miniaturas `thumb`.
  - **T-032f, contract** (depende da b e da e): sai `imageUrls` (coluna, contrato, formulário) e a pasta pública de
    fotos de demo; teste do seed pelo `/img/**`; READMEs.

## Decisões de teste
- **Bom teste aqui** olha só o que quem usa a API ou a tela consegue observar: status HTTP, corpo da resposta, o que
  existe (ou não) no storage, o que aparece na tela. Nada de conferir tabela, chamada ao SDK ou estrutura interna do agregado.
- **Seam 1 — API do Catalog (principal, já existe):** `CatalogApiFactory` com SQL Server e Kafka reais **mais um
  SeaweedFS real** (Testcontainers, imagem genérica, com bucket e CORS criados no `InitializeAsync`, como o factory já
  faz com os tópicos). O teste faz o que o navegador faz: pede a URL, faz o PUT nela, confirma, publica, lê
  `GET /products`. Cobre:
  - caminho feliz;
  - Rascunho fora da listagem e com 404 para os outros;
  - publicar sem Foto (422) e publicar duas vezes (409);
  - tipo, tamanho e dimensão recusados, com o `tmp` apagado;
  - a nona Foto;
  - Foto repetida;
  - remover e tornar Capa;
  - descartar Rascunho, apagando os objetos, e recusar o descarte de produto Publicado;
  - `GET /products/mine`;
  - URLs `images` assinadas e no formato fixo, conferidas pelo formato e pela assinatura, sem baixar do imgproxy;
  - `order.placed` com Rascunho vira `stock.rejected`, pelo fluxo do `StockReservationTests`.
- **Seam 2 — domínio `Product` (já existe, `ProductTests`):** só as regras puras, ou seja, publicar sem Foto, publicar
  só de ida, Fotos só em Rascunho, limite de 8, Capa na posição 0 e a primeira Foto como Capa, hash repetido idempotente.
- **Seam 3 — Gateway (já existe, `GatewayRoutingTests`):** `/img/**` encaminha para o imgproxy e devolve o
  `Cache-Control` imutável.
- **Seam 4 — web no Vitest (já existe):** o app inteiro com a API falsa (MSW), como `NewProductPage.test.tsx` e os
  testes de página. Cobre:
  - criar leva à tela de Fotos;
  - enviar (com PUT simulado), andamento e erro por arquivo;
  - remover e tornar Capa;
  - Publicar desligado sem Foto, e publicar leva ao produto;
  - descartar com confirmação;
  - "Seus rascunhos";
  - cartão com a Capa e galeria com miniaturas.

  Busca por papel e nome acessível.
- **Seam 5 — ponta a ponta (já existe):**
  - **E2E Playwright no `e2e/`:** um teste novo de Fotos sobe uma foto real com GPS no EXIF, publica, vê a Capa na
    vitrine, confere que a Variação baixada pelo `/img/**` não tem GPS e que uma URL sem assinatura dá 403.
    `checkout.spec.ts` se adapta para criar → Foto → publicar.
  - **Seed:** o teste de integração do `demo/test/integration` confere que toda Foto dos produtos abre pelo `/img/**`.
  - **k6:** sem teste próprio; a prova é o cenário `compra` rodar com o upload no setup.
- **Prior art:** `ProductsApiTests.cs` e `StockReservationTests.cs` (Catalog), `GatewayRoutingTests.cs`,
  `NewProductPage.test.tsx` e os testes de página com MSW, `e2e/tests/checkout.spec.ts`, `demo/test/integration`.

## Fora de escopo
- Editar os campos do produto, editar as Fotos de um Publicado, pausar, arrastar para reordenar, "Meus anúncios"
  completo e anúncio em etapas (fase E).
- Logo da Loja (fase F; o prefixo `stores/` só fica reservado).
- Variações com estoque próprio (Preto/Azul, P/M/G).
- Worker Kafka de imagens e evento `product.*` de publicação.
- Limitar o tamanho já no PUT (POST pré-assinado com `content-length-range`, não testado no SeaweedFS).
- CDN, deploy na nuvem e Cloudflare R2 (só ficam possíveis pela configuração).
- Métricas do imgproxy e do SeaweedFS no Prometheus/Grafana.
- Atributos obrigatórios conferidos ao publicar (vêm com a T-029).

## Notas / decisões tomadas durante a tarefa
- 2026-12-01 (`/grill-with-docs`): decisões da fase C fechadas com o dono (issue 02, seção "Fase C"); glossário ganhou
  Rascunho, Publicado, Foto e Variação de foto; ADR-009.
- 2026-12-01 (`/to-spec`): seams confirmados com o dono — API do Catalog com SeaweedFS real (principal), domínio
  `Product`, rota `/img/**` no Gateway, app no Vitest e ponta a ponta (E2E de Fotos + teste do seed; k6 pela execução).
  Spec completa; triagem `ready-for-agent`.
- Para a T-029: os Atributos obrigatórios da Categoria são conferidos em `Product.Publish`, não no `Create`.
- 2026-12-01 (`/to-tickets`): fatias redivididas com o dono em T-032a–f (*expand → contract*): a T-032a antiga juntava
  infra, ciclo de vida e a adaptação de todos os clientes, e não cabia numa janela de contexto. A T-029 passa a
  depender da T-032b, onde nasce o `Publish`.
- 2026-12-02 (T-032a): o ImageSharp exige chave de licença da Six Labors em build Release nas versões sem alerta
  (3.2+ e 4.x). O dono decidiu trocá-lo por um leitor de cabeçalho próprio (`ImageHeaderInspector`); ADR-009 revista.
