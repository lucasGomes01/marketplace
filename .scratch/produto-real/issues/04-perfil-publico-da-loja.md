# 04 — Perfil público da loja

Type: grilling
Status: resolved
Blocked by: —

## Pergunta
Onde mora o nome/logo da loja e a reputação, sem um serviço ler o banco do outro?

## A decidir
- Nome da loja no Users (ao ativar o perfil de vendedor) + `GET /users/{id}/store` público, ou um serviço novo.
- O Catalog guarda uma cópia do nome da loja (evento `seller.profile-updated`) para a vitrine não chamar o Users a cada cartão?
- Avaliações: do produto, da loja ou das duas; só quem recebeu o pedido (`Delivered`) avalia? Em qual serviço.

## Answer

Decidido com o humano em 2026-11-29 (grilling em três rodadas). O porquê está no **ADR-007**. Termos novos no
glossário: Loja, Avaliação, Reputação. Ainda não virou `T-NNN`: a fase F depende da fase C (logo pelo mesmo upload),
que ainda não tem ticket. Os tickets da F saem quando a C for especificada.

1. **Loja no Users**, 1:1 com o Vendedor. "Quero vender" passa a pedir o **nome da loja**, e o slug é gerado a
   partir dele (único). Na migração, quem já vende recebe o próprio `Name` como nome da loja. Público
   `GET /stores/{slug}` e edição em `PUT /users/me/store` (nome, descrição, logo).
2. **Slug fixo**: renomear troca só o nome exibido, e os links já divulgados continuam abrindo.
3. **"Vendido por" na vitrine**: o Users publica `seller.store-updated` pelo outbox (ganha outbox + produtor Kafka,
   reaproveitando o do Catalog). O Catalog guarda `SellerStores (SellerId, StoreName, Slug, LogoKey)` e devolve a
   loja junto com o produto.
4. **Avaliação só de produto**: 1–5 estrelas obrigatórias, texto opcional (~1000 caracteres). **Uma por Comprador
   por Product**: comprar de novo e avaliar edita a dele.
5. **Quem avalia**: só o Comprador com envio **Delivered** ("Recebi") daquele vendedor contendo o produto.
6. **Onde mora**: no **Catalog**, que consome `shipment.status-changed`. Com `Delivered`, grava a permissão
   (`BuyerId, ProductId, OrderId`). O **Orders** passa a incluir os `productIds` do envio no evento (campo novo,
   compatível). Resumo no produto: média, total, distribuição por estrelas.
7. **Reputação da Loja** (calculada no Catalog): média das avaliações dos produtos dela, número de avaliações e
   "N vendas concluídas" (envios Delivered). Sem selos.
8. **Logo**: mesmo caminho das fotos da fase C (pré-assinado no SeaweedFS + imgproxy, bucket `stores`). O Users
   reaproveita o módulo de armazenamento do Catalog. Sem logo, aparece o ícone neutro lucide `store` (sem avatar
   com letra). **A fase F depende da C.**
9. **Página `/loja/{slug}`**: cabeçalho vindo do Users (logo, nome, descrição, "vende desde", Reputação) + grade do
   Catalog com `?seller={id}`, reaproveitando a vitrine da T-028.
10. **Fora desta fase**: resposta do vendedor a avaliações, denúncia/moderação de avaliações, "seguir loja".

