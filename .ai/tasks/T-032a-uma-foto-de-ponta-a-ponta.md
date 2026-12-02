# T-032a — Uma Foto de ponta a ponta (bala traçadora, expand)

- **Serviço:** Infra + Catalog + Gateway + Web
- **Depende de:** T-030, T-031
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-032 (spec completa lá; ADR-009). Provar o caminho inteiro da Foto com o menor recorte possível: o Seller
envia **uma** Foto para um produto seu, direto do navegador para o armazenamento de objetos, e o cartão da vitrine
mostra a Capa numa Variação de foto leve, sem GPS. É a fase *expand*: `images` entra **ao lado** de `imageUrls` e o
ciclo de vida do produto não muda, então seed, k6 e E2E continuam verdes sem mexer neles.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] O compose sobe `seaweedfs` e `imgproxy`. O `media-init` cria o bucket privado `media`, o CORS (origens do web
      em dev e no preview do E2E) e a regra que apaga `tmp/` em 1 dia, e sai `Exited (0)`. Credenciais S3 e a
      chave/sal do imgproxy vêm do `.env`, com valores de dev no `.env.example`.
- [x] Dado um Seller dono do produto, quando ele chama `POST /products/{id}/photos/uploads` com `{ contentType, size }`,
      então recebe `{ uploadId, uploadUrl }`, uma URL pré-assinada para o host **público** do storage que aceita um PUT
      com aquele `Content-Type`. Quem não é o dono recebe 404, e quem não está autenticado recebe 401.
- [x] Dado o PUT feito, quando o Seller chama `POST /products/{id}/photos` com `{ uploadId }`, então a Foto é ligada
      ao produto (com largura, altura e hash), o objeto vai para a chave final `products/{productId}/{hash}.{ext}` e o
      `tmp` é apagado.
- [x] `GET /products` e `GET /products/{id}` devolvem `images: [{ id, width, height, urls: { thumb, card, large } }]`,
      com caminhos `/img/...` assinados e determinísticos (160/400/1200 px, formato automático), **e** ainda o `imageUrls`.
- [x] O Gateway encaminha `/img/**` ao imgproxy com `Cache-Control: public, max-age=31536000, immutable`.
- [x] No web, o Seller dono vê "Enviar foto" na página do próprio produto. Enviada a Foto, o cartão da vitrine mostra
      a Capa (`card`), e cai no `imageUrls` quando o produto não tem Foto.
- [x] E2E: uma foto com GPS no EXIF, enviada pela tela, aparece no cartão; a Variação baixada pelo `/img/**` não tem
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
- ~~Dimensões com `SixLabors.ImageSharp` 4.1.4 (`Image.Identify`).~~ Trocado pelo leitor de cabeçalho próprio
  (ver a nota de 2026-12-02 abaixo).
- Atualizar o CLAUDE.md (containers que devem existir, portas) e o `context/architecture.md`.
- 2026-12-01 (implementação): **bloqueio de licença do ImageSharp.** O 4.1.4 (e também o 3.2.x, as únicas linhas sem
  alerta) exige chave da Six Labors em build **Release**: sem `SixLaborsLicenseKey`/`sixlabors.lic` o build falha
  (`dotnet build -c Release`, o `Dockerfile.dotnet` e o CI). Em Debug só avisa, por isso os testes passam. Decisão do
  dono pendente: (a) obter uma chave e passá-la ao CI e ao Docker como segredo, ou (b) trocar a implementação de
  `IImageInspector` (porta da Application; só `Catalog.Infrastructure/Photos/ImageSharpInspector.cs` muda) por leitura
  do cabeçalho JPEG/PNG/WebP sem dependência ou por uma lib permissiva, e atualizar a ADR-009. Por isso a tarefa fica
  `doing` e o E2E de Fotos (`e2e/tests/fotos.spec.ts`) foi escrito mas **não rodou** (a imagem do Catalog não compila).
- Infra conferida à mão num projeto compose separado: `seaweedfs` sobe saudável, `media-init` cria bucket, CORS e ciclo
  de vida e sai `Exited (0)` (idempotente); o imgproxy v4 com a URL assinada devolve 400 px (avif com `Accept`, jpeg
  sem), sem a câmera do EXIF, e `/insecure` dá 403.
- Escolhas: confirmação que não encontra o `tmp` ou que não é imagem → **422** (`Error.Unprocessable`, tipo novo no
  BuildingBlocks, que serve ao `publish` da T-032b). A extensão da chave final vem do formato detectado, não do
  `Content-Type`. Hash = SHA-256 completo (64 hex). Imagens fixadas: `chrislusf/seaweedfs:4.55`,
  `ghcr.io/imgproxy/imgproxy:v4.0.25`. Rota `/img/**` só GET/HEAD, com o `Cache-Control` imutável só em sucesso.
- Fixture do E2E `e2e/fixtures/foto-com-gps.jpg` (1200×900, EXIF com câmera "E2E-CAMERA" e GPS), gerada uma vez.
  Os testes de integração do Catalog usam a mesma foto (ligada ao projeto em `Fixtures/`).
- 2026-12-02: **o dono decidiu a opção (b).** O ImageSharp saiu da solution; as dimensões vêm do
  `ImageHeaderInspector` (Catalog.Infrastructure/Photos): JPEG (SOFn, pulando APPn/EXIF), PNG (IHDR) e WebP
  (VP8/VP8L/VP8X), só leituras dentro do arquivo, sem dependência. Testes unitários com amostras montadas byte a byte
  (`ImageHeaderInspectorTests`). ADR-009 revista. `dotnet build -c Release` sem erro; imagens construídas, compose
  com `--profile apps` no ar e os E2E (`fotos`, `checkout`, `tema`) verdes. Tarefa `done`.
- 2026-12-02: o teste "explains a photo address the API refused…" do `NewProductPage` estourava 15 s na suíte
  inteira com a máquina carregada (digitava 530 teclas); agora cola o texto.
