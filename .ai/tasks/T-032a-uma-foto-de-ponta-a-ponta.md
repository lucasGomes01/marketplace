# T-032a — Uma Foto de ponta a ponta (bala traçadora, expand)

- **Serviço:** Infra + Catalog + Gateway + Web
- **Depende de:** T-030, T-031
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-032 (spec completa lá; ADR-009). Provar o caminho inteiro da Foto com o menor recorte possível: o Seller
envia **uma** Foto para um produto seu, direto do navegador para o armazenamento de objetos, e o cartão da vitrine
mostra a Capa numa Variação de foto leve, sem GPS. É a fase *expand*: `images` entra **ao lado** de `imageUrls` e o
ciclo de vida do produto não muda, então seed, k6 e E2E continuam verdes sem mexer neles.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] O compose sobe `seaweedfs` e `imgproxy`. O `media-init` cria o bucket privado `media`, o CORS (origens do web
      em dev e no preview do E2E) e a regra que apaga `tmp/` em 1 dia, e sai `Exited (0)`. Credenciais S3 e a
      chave/sal do imgproxy vêm do `.env`, com valores de dev no `.env.example`.
- [ ] Dado um Seller dono do produto, quando ele chama `POST /products/{id}/photos/uploads` com `{ contentType, size }`,
      então recebe `{ uploadId, uploadUrl }`, uma URL pré-assinada para o host **público** do storage que aceita um PUT
      com aquele `Content-Type`. Quem não é o dono recebe 404, e quem não está autenticado recebe 401.
- [ ] Dado o PUT feito, quando o Seller chama `POST /products/{id}/photos` com `{ uploadId }`, então a Foto é ligada
      ao produto (com largura, altura e hash), o objeto vai para a chave final `products/{productId}/{hash}.{ext}` e o
      `tmp` é apagado.
- [ ] `GET /products` e `GET /products/{id}` devolvem `images: [{ id, width, height, urls: { thumb, card, large } }]`,
      com caminhos `/img/...` assinados e determinísticos (160/400/1200 px, formato automático), **e** ainda o `imageUrls`.
- [ ] O Gateway encaminha `/img/**` ao imgproxy com `Cache-Control: public, max-age=31536000, immutable`.
- [ ] No web, o Seller dono vê "Enviar foto" na página do próprio produto. Enviada a Foto, o cartão da vitrine mostra
      a Capa (`card`), e cai no `imageUrls` quando o produto não tem Foto.
- [ ] E2E: uma foto com GPS no EXIF, enviada pela tela, aparece no cartão; a Variação baixada pelo `/img/**` não tem
      GPS; a mesma URL sem assinatura dá 403.

## Testes esperados
- Unit: domínio `Product` com `AddPhoto` (Capa = primeira), em `ProductTests`.
- Integração: `CatalogApiFactory` ganha um SeaweedFS real (Testcontainers). O teste faz o que o navegador faz:
  pede a URL, faz o PUT, confirma e lê `images`. Confere a assinatura e o formato das URLs, sem baixar do imgproxy.
  No Gateway, a rota `/img/**` com o `Cache-Control`, em `GatewayRoutingTests`.
- Web (Vitest + MSW): botão "Enviar foto" só para o dono; cartão com a Capa; queda para o `imageUrls`.
- E2E: o teste novo de Fotos acima.

## Fora de escopo
- Status Rascunho/Publicado e "Fotos só em Rascunho" (T-032b).
- Limites, Foto repetida, remover, tornar Capa e várias de uma vez (T-032c).
- Galeria na página do produto (T-032e). Remover o `imageUrls` (T-032f).

## Notas / decisões tomadas durante a tarefa
- Dois clientes S3, padrão do protótipo 02: um no endereço interno (`Storage:ServiceUrl`), que conversa com o
  storage, e outro no público (`Storage:PublicUrl`), que **só assina**. `ForcePathStyle` nos dois.
- O PUT pré-assinado não limita tamanho; a conferência fica para a confirmação (os limites vêm na T-032c).
- Dimensões com `SixLabors.ImageSharp` 4.1.4 (`Image.Identify`). É uma dependência nova (ADR-009), porque as
  versões abaixo de 3.2.0 e de 4.1.2 têm alertas altos.
- Atualizar o CLAUDE.md (containers que devem existir, portas) e o `context/architecture.md`.
