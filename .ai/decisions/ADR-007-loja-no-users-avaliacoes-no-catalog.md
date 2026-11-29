# ADR-007 — Loja no Users (copiada por evento no Catalog) e Avaliações no Catalog

- **Data:** 2026-11-29
- **Status:** aceita (decidida em `.scratch/produto-real/issues/04`; implementação na fase F do mapa "produto real")

## Contexto
O produto guarda só o `SellerId`: a vitrine não tem como mostrar "vendido por" nem uma página da loja. Também não
existem avaliações. Três serviços sabem um pedaço cada:

- o **Users** sabe quem é Vendedor (`IsSeller`), mas não publica nem consome eventos;
- o **Catalog** é dono da vitrine e da página do produto, que é onde a loja e as avaliações aparecem;
- o **Orders** sabe quem recebeu o quê: o comprador marca o envio do vendedor como `Delivered`
  e o Orders publica `shipment.status-changed` (sem os produtos do envio).

Pela ADR-001, nenhum serviço lê o banco de outro.

## Decisão
1. **A Loja mora no Users**, como parte do perfil de vendedor (1:1 com a conta): nome (pedido ao ativar), slug
   fixo, descrição e logo. `GET /stores/{slug}` é público e `PUT /users/me/store` serve para editar. O logo segue o
   caminho das fotos da fase C (upload pré-assinado no SeaweedFS + imgproxy, bucket `stores`).
2. **O Catalog guarda uma cópia** (`SellerStores: SellerId, StoreName, Slug, LogoKey`), mantida pelo evento
   `seller.store-updated`, que o Users publica pelo outbox (ADR-005). A vitrine devolve "vendido por" na mesma
   resposta e o cache do gateway continua valendo.
3. **As Avaliações moram no Catalog.** Ele consome `shipment.status-changed`: com `Delivered`, grava a permissão
   de avaliar (`BuyerId, ProductId, OrderId`). Para isso o Orders passa a incluir os `productIds` do envio no
   evento (um campo a mais, compatível). O Catalog mantém no produto um resumo (média, total, distribuição) e, na
   Loja, a **Reputação**: média das avaliações dos produtos dela, número de avaliações e vendas concluídas.

## Alternativas consideradas
- **Serviço `Stores` novo:** seria um quinto serviço com só um CRUD dentro, e o perfil de vendedor ficaria dividido
  entre dois lugares.
- **Web ou gateway compondo a Loja em cada página** (`GET /stores?ids=…`): sem cópia e sem consistência eventual,
  mas cada grade da vitrine vira duas chamadas e o cache da vitrine deixa de bastar sozinho.
- **Avaliações no Orders**, que já sabe quem recebeu: o resumo teria que ir de volta para o Catalog por outro
  evento (`review.submitted`), e a página do produto dependeria de dois serviços.
- **Serviço `Reviews` novo:** mais um banco e mais um consumidor para um recurso pequeno.
- **Avaliar produto e loja separadamente** (como o Mercado Livre): pede duas notas ao comprador. Calcular a
  Reputação a partir das avaliações dos produtos rende os mesmos prints com uma avaliação só.

## Consequências
- (+) Vitrine e página do produto continuam numa chamada só, com loja e nota juntas.
- (+) O Users entra no fluxo de eventos, reaproveitando outbox e produtor que já existem no .NET.
- (−) Consistência eventual: depois de renomear a loja, a vitrine leva alguns segundos para mostrar o nome novo.
- (−) O Catalog passa a depender do contrato do `shipment.status-changed` do Orders (com `productIds`).
- (−) A Reputação não mede atendimento, só produto e entrega. Uma avaliação própria da loja exigiria mudar o modelo.
