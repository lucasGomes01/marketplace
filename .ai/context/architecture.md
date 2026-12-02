# Arquitetura

```
             ┌──────────────┐
  React ───▶ │ Gateway YARP │ :5000   (/api/users, /api/auth, /api/products, /api/cart, /api/orders, /api/shipments, /img)
  :5173      └──────┬───────┘
     ┌──────────────┼───────────────┬───────────────┐
     ▼              ▼               ▼               ▼
  Users :5001   Catalog :5002   Cart :5003     Orders :5004 (Go)
  UsersDb       CatalogDb       CartDb         OrdersDb         ← SQL Server (1 banco por serviço)
                    │               │               │
                    └──────── Kafka (um tópico por evento) ────────┘
```

## Serviços
| Serviço | Stack | Responsabilidade | Porta local |
|---|---|---|---|
| Gateway | .NET 10 + YARP | Roteamento, CORS, (futuro) rate limit | 5000 |
| Users | .NET 10 + EF Core | Cadastro, login, emissão de JWT | 5001 |
| Catalog | .NET 10 + EF Core | Produtos e estoque | 5002 |
| Cart | .NET 10 + EF Core | Carrinho do comprador, checkout | 5003 |
| Orders | Go (stdlib + go-mssqldb + franz-go) | Pedidos e ciclo de vida | 5004 |
| Web | React + TS + Vite | UI | 5173 |

No Docker, cada serviço escuta em `8080`; o gateway é exposto em `localhost:5000`.

## Fotos (T-032, ADR-009)
```
  navegador ──PUT (URL pré-assinada)──▶ SeaweedFS :8333  bucket privado "media"
      │                                     ▲  tmp/{productId}/{uploadId} → products/{productId}/{hash}.{ext}
      │  POST /api/products/{id}/photos/uploads · /photos      │ HEAD, lê, copia, apaga (AWSSDK.S3)
      └──▶ Gateway ──▶ Catalog ─────────────────────────────────┘
      GET /img/{assinatura}/rs:fit:400:400/plain/s3://media/... ──▶ Gateway ──▶ imgproxy (sem porta) ──▶ SeaweedFS
```
- O arquivo **não passa** pela API: o Catalog assina um PUT para o host **público** do storage (`Storage:PublicUrl`,
  dois clientes S3: um interno que conversa, outro público que só assina) e, na confirmação, confere o objeto, lê as
  dimensões, calcula o SHA-256, copia para a chave final imutável e apaga o `tmp`. O CatalogDb guarda só a chave
  (tabela `ProductImages`).
- `GET /products` e `GET /products/{id}` devolvem `images[].urls.{thumb,card,large}` (160/400/1200 px): caminhos
  `/img/...` assinados com a chave/sal do imgproxy, sem validade (o mesmo arquivo gera sempre a mesma URL). O gateway
  responde com `Cache-Control: public, max-age=31536000, immutable`; o imgproxy escolhe webp/avif pelo `Accept`,
  remove EXIF/GPS e recusa URL sem assinatura (403).
- Rascunho e Publicado (T-032b): `POST /products` cria em `Draft`; `POST /products/{id}/publish` (dono, ≥ 1 Foto)
  passa a `Published`, sem volta. `GET /products` lista só `Published`; `GET /products/{id}` de um Rascunho é 404 para
  quem não é o dono (inclusive sem token). O Cart pergunta sem o token do comprador, então recusa o Rascunho; a reserva
  do `order.placed` também o trata como indisponível (`stock.rejected`). Fotos só mudam em `Draft` (409 depois).
- Compose: `seaweedfs` (porta 8333), `media-init` (bucket, CORS das origens do web 5173/4173, `tmp/` apagado em 1 dia;
  sai `Exited (0)`) e `imgproxy`. Credenciais e chave/sal no `.env`.

## Estrutura de cada serviço .NET (camadas SOLID — ADR-004)
```
Api ──► Application ──► Domain          (as setas só apontam para dentro)
 │           ▲
 └──► Infrastructure (implementa as interfaces da Application)
```
- `X.Domain`: entidades, value objects e regras. Só a biblioteca padrão.
- `X.Application`: casos de uso (`IHandler<TRequest, TResponse>` → `Result<T>`), **portas** em `Abstractions/`
  (repositórios, hasher, emissor de token, publicador de eventos) e DTOs. Uma pasta por caso de uso (`Register/`, `Login/`).
- `X.Infrastructure`: EF Core (`Persistence/`: DbContext, configurações, migrations, repositórios), segurança, Kafka.
  Expõe `AddXInfrastructure(configuration)`.
- `X.Api`: endpoints finos em `Endpoints/` + `Program.cs` (composition root).
- `tests/X/X.UnitTests`: domínio, casos de uso com fakes em memória e **testes de arquitetura** (regra de dependência).
- `tests/X/X.IntegrationTests`: `WebApplicationFactory` + **Testcontainers** (SQL Server e Kafka reais).
- Compartilhados: `BuildingBlocks.Application` (`Result`, `Error`, `IHandler`, `AddHandlersFrom`),
  `BuildingBlocks.Api` (`ToHttpResult`), `BuildingBlocks.Auth` (JWT), `BuildingBlocks.Messaging` (Kafka),
  `BuildingBlocks.Outbox` (evento na mesma transação do dado + relay para o Kafka, ADR-005).
- Referência completa: serviço **Users**.

## Orders (Go)
```
cmd/orders/main.go        wiring
internal/order/           domínio (Order, status, regras): testes unitários
internal/api/             handlers HTTP (net/http, roteamento do Go 1.22+)
internal/store/           repositório SQL Server (+ tabela do outbox e lock do relay)
internal/outbox/          relay do outbox: publica em ordem, um ativo por vez (ADR-005)
internal/messaging/       consumer Kafka e transporte do relay (franz-go)
```

## Comunicação
- **Síncrona (HTTP):** só quando a resposta é necessária na hora.
  Ex.: o Cart consulta o Catalog (`GET /products/{id}`, timeout 5 s) para obter preço e estoque ao adicionar um item.
  Dependência fora do ar → `Error.Unavailable` → **503** (nunca 500). URL base em `Services:<Serviço>`.
- **Assíncrona (Kafka):** para tudo que é consequência de um fato. Tópicos, chaves e contratos em `events.md`.
- Um tópico por tipo de evento (`cart.checked-out`, `order.placed`...). Chave = id do agregado (ordem por pedido).
  Cada serviço consome com seu próprio consumer group (`orders-service`, `catalog-service`...).
- Kafka UI em http://localhost:8080 para ver tópicos, mensagens e offsets dos grupos.
- Consumidores devem ser **idempotentes** (guardar o `eventId` já processado).
- **Publicação pelo outbox (T-027, ADR-005):** nenhum serviço publica direto no Kafka. O evento é gravado na tabela
  `OutboxMessages` do próprio banco, **na mesma transação** da mudança; um relay em segundo plano publica em ordem
  (uma instância ativa por serviço, lock `sp_getapplock`) e marca `PublishedAt`. A API não depende do Kafka estar no
  ar: o evento espera no outbox. Painel "Outbox" no Grafana: pendentes e idade do mais antigo.
- .NET: `AddKafkaEventConsumer<TEvent,THandler>(tópico, grupo)` (BuildingBlocks.Messaging) — escopo de DI por mensagem,
  commit só depois de processar, nova tentativa com backoff, JSON inválido/`InvalidEventException` registrados e pulados.
  Go (Orders): mesmo comportamento em `internal/messaging`.

## Fluxo de checkout (implementado até a T-012)
1. `POST /api/cart/checkout` → o Cart esvazia o carrinho e grava `cart.checked-out` (itens com snapshot de preço) no
   outbox, na mesma transação. Responde `202 { checkoutId, orderId }` (o pedido nasce de forma assíncrona;
   `orderId` = `checkoutId`), mesmo com o Kafka fora.
2. O Orders consome → cria `Order(Pending)` com `order.placed` no outbox (mesma transação).
3. O Catalog consome `order.placed` → baixa o estoque (tudo ou nada, na mesma transação da `StockReservation` e do
   evento de resultado; `rowversion` em `Products` resolve a disputa pela última unidade) → `stock.reserved` ou `stock.rejected`.
4. O Orders consome → `Confirmed` ou `Rejected`.

## Envio (T-023/T-024)
Cada pedido tem **um envio por vendedor** (`OrderShipments`). Pedido `Confirmed` → o vendedor avança o dele em
`PUT /api/shipments/{orderId}/status` (`Picked → Packed → Shipped`); o comprador confirma o recebimento em
`POST /api/orders/{id}/shipments/{sellerId}/delivery` (`Delivered`). Cada etapa grava `shipment.status-changed` no
outbox junto com o envio.

## Observabilidade (T-022)
- OpenTelemetry em todos os serviços (.NET: `BuildingBlocks.Observability`; Go: `internal/telemetry`), exportando OTLP
  para o serviço `observability` (Grafana + Prometheus + Tempo + Loki). Sem `OTEL_EXPORTER_OTLP_ENDPOINT`, nada é exportado.
- O trace atravessa o Kafka: quem publica grava `traceparent` (W3C) nos headers; quem consome continua o trace.
  Com o outbox, o `traceparent` da requisição é gravado na linha e o relay o usa como pai do span de envio.
- Métricas de negócio: `marketplace.orders{status}`, `marketplace.order.settle.duration`, `marketplace.stock.reservations{outcome}`,
  `marketplace.outbox.pending` e `marketplace.outbox.oldest_age` (por serviço).
- Testes de carga (k6) vão para o mesmo Prometheus com `versao`/`cenario` — painel "Marketplace" compara versões.

## Autenticação
O Users emite o JWT (HS256 no MVP; chave em config). Cada serviço valida o JWT (mesma chave e issuer).
Claims: `sub` (userId), `email`, `role` — **um claim por papel ativo** (`["Buyer"]` ou `["Buyer","Seller"]`).
Ao ativar o perfil de vendedor (`POST /api/users/me/seller`) a resposta traz um token novo com o papel `Seller`.

Tudo vive em `src/building-blocks/BuildingBlocks.Auth`. Para proteger um serviço .NET:
```csharp
builder.Services.AddMarketplaceJwtAuth(builder.Configuration);   // lê a seção "Jwt"
app.UseAuthentication(); app.UseAuthorization();
app.MapPost("/products", ...).RequireAuthorization(MarketplacePolicies.Seller);
var userId = httpContext.User.GetUserId();
```
O Orders (Go) deve validar o mesmo token: HS256, `iss=marketplace-users`, `aud=marketplace`, a mesma chave.
