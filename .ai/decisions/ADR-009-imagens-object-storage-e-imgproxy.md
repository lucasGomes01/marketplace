# ADR-009 — Fotos em object storage S3 (SeaweedFS), upload pré-assinado e variações pelo imgproxy

- **Data:** 2026-12-01
- **Status:** aceita (decidida em `.scratch/produto-real/issues/02`, provada no protótipo `prototipo-02-imagens`;
  implementação na fase C do mapa "produto real", T-032). Revista em 2026-12-02: leitor de cabeçalho próprio no
  lugar do ImageSharp (ver "Revisão" no fim).

## Contexto
Hoje o Product guarda `ImageUrls`, uma lista de URLs digitadas. Não há upload. Os produtos de demo (T-030d) apontam
para fotos na pasta pública do web. Para parecer produto de verdade, o Seller precisa enviar Fotos, a vitrine precisa
de tamanhos leves e o arquivo original não pode vazar metadados pessoais (EXIF com o GPS da casa do vendedor).
Tudo isso sem custo, rodando no compose.

## Decisão
1. **Object storage S3-compatível**, nunca o banco nem o disco do serviço: **SeaweedFS** no compose, bucket privado
   `media` com prefixo por dono (`products/{productId}/{hash}.{ext}`, depois `stores/...`). O CatalogDb guarda só
   a chave (tabela `ProductImages`). O Catalog usa `AWSSDK.S3` com dois clientes: um no endereço interno, que
   conversa com o storage, e outro no endereço público, que **só assina** URLs.
2. **Upload direto do navegador por URL pré-assinada**: o arquivo não passa pelo Catalog nem pelo Gateway. O PUT vai
   para `tmp/`, e a **confirmação** (HEAD, limites, ≥ 600×600, hash) copia para a chave final imutável e apaga o
   `tmp`. Uma regra de ciclo de vida apaga o `tmp/` abandonado em 1 dia. O PUT pré-assinado **não limita tamanho**,
   por isso a confirmação confere e apaga o que passar do limite.
3. **Variações sob demanda pelo imgproxy**, servidas pelo Gateway em `/img/**`. O Catalog devolve, para cada Foto,
   três URLs fixas (miniatura, cartão, ampliada) **assinadas** com a chave do imgproxy e sem validade. Assim ninguém
   usa o imgproxy como redimensionador grátis, e o cache da vitrine continua valendo. O imgproxy remove os metadados.
4. O bucket, o CORS e o ciclo de vida são criados por um container `media-init`, que roda e sai (como o
   `kafka-init`). O Catalog só lê e grava.

## Alternativas consideradas
- **MinIO**: era o citado na I-13. O projeto comunitário parou de publicar imagens em out/2025 e foi arquivado
  em 2026. Garage e RustFS ficaram de reserva; o SeaweedFS funcionou de primeira no protótipo.
- **Upload pela API** (multipart no Catalog): mais simples de validar, mas o arquivo atravessa o Gateway e o serviço,
  que é justamente o que o mercado evita.
- **Variações geradas por um worker** que consome um evento `product.image-uploaded`: mostraria mais Kafka, mas é
  mais código, ocupa disco com tamanhos que ninguém pediu e não tira o original da frente.
- **Chave final direto no PUT** (sem `tmp/`): o hash só se conhece depois do upload, e um PUT nunca confirmado
  ficaria para sempre fora do alcance da regra de ciclo de vida.

## Consequências
- Dois containers a mais no compose (~340 MB), mais credenciais S3 e chave/sal do imgproxy no `.env`.
- O contrato do produto troca `imageUrls` por `images`. O formulário deixa de aceitar URL, e o seed de demo, o k6 e
  o E2E passam a enviar Fotos pelo fluxo real. A pasta `public/demo/fotos` sai do web.
- O k6 roda dentro da rede do Docker e precisa enviar o PUT ao endereço interno, forçando o `Host` público da
  assinatura.
- Ler as dimensões usa um **leitor de cabeçalho próprio** (`ImageHeaderInspector` no Catalog.Infrastructure, atrás
  da porta `IImageInspector`): JPEG (marcadores SOFn), PNG (IHDR) e WebP (VP8, VP8L, VP8X), sem decodificar a imagem
  e sem dependência. Qualquer outro arquivo não é imagem.

## Revisão 2026-12-02 (decidida pelo dono)
A versão original desta ADR previa `SixLabors.ImageSharp` ≥ 4.1.2 (`Image.Identify`), porque as versões abaixo de
3.2.0 e de 4.1.2 têm alertas altos. Na implementação (T-032a) vimos que as linhas sem alerta, **3.2+ e 4.x, exigem
uma chave de licença da Six Labors em build Release**: sem ela, `dotnet build -c Release`, o CI e a imagem Docker do
Catalog falham (em Debug só avisa). O dono decidiu tirar o ImageSharp e ler só o cabeçalho com código próprio: só
precisamos de formato, largura e altura, e o imgproxy já faz todo o processamento de imagem.
- Ir para a nuvem só muda a configuração: Cloudflare R2 no lugar do SeaweedFS (sem custo de saída), e o mesmo
  imgproxy atrás do cache da Cloudflare.
