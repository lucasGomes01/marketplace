# 02 — Armazenamento e processamento de imagens

Type: prototype
Status: resolved
Blocked by: —

## Pergunta
SeaweedFS + imgproxy funcionam no compose com upload pré-assinado direto do navegador?

## Protótipo (descartável)
- Subir SeaweedFS (S3 na 8333) e imgproxy no compose; criar o bucket `products`.
- Gerar uma URL pré-assinada com `AWSSDK.S3` (`ServiceURL` interno, host público separado) e fazer o upload pelo navegador.
- Abrir a mesma foto pelo imgproxy em 400 px webp e conferir que o EXIF sumiu.
- Comparar com Garage/RustFS só se o SeaweedFS der trabalho.

## A decidir
- Variações sob demanda (imgproxy) **ou** geradas por um worker que consome um evento `product.image-uploaded`
  (mais código, mas mostra mais o Kafka). Recomendação: imgproxy.
- Upload antes do produto existir: anúncio em **rascunho** (recomendado) ou prefixo `tmp/` ligado na publicação.
- Limites: até 8 fotos, 10 MB cada, jpeg/png/webp, mínimo 600×600.

## Answer

**Sim, funciona.** Protótipo descartável em [`../prototipo-02-imagens/`](../prototipo-02-imagens/) (compose próprio,
projeto `proto-imagens`: SeaweedFS + imgproxy + uma API .NET de um arquivo com `AWSSDK.S3`). Rodado em 2026-11-29:

| Verificação | Resultado |
|---|---|
| Bucket, CORS e regra de ciclo de vida `tmp/` (1 dia) criados pela API na subida, via SDK | OK (a expiração em si não foi observada: leva 1 dia) |
| URL pré-assinada + `PUT` direto do navegador (origem `localhost:5099` → `localhost:8333`) | 200 |
| Armadilha do host interno | Resolvida com **dois clientes**: um com `ServiceUrl` interno (`seaweedfs:8333`) que conversa com o storage, outro com `PublicUrl` (`localhost:8333`) que **só assina** (não abre conexão) |
| `Content-Type` diferente do assinado | 403 (o tipo fica preso na assinatura) |
| Arquivo de 12 MB numa URL pedida para 1 KB | **200: PUT pré-assinado não limita tamanho.** A confirmação (HEAD) recusou e apagou |
| Assinatura adulterada / GET anônimo no bucket | 403 / 403 (bucket privado) |
| imgproxy `rs:fit:400:400/f:webp` | JPEG 1600×1200 de 98 KB → webp 400×300 de 8 KB |
| EXIF | GPS e câmera **removidos**. Sobra um EXIF mínimo de 126 bytes que a libvips escreve (orientação, resolução, dimensões); nada pessoal |
| imgproxy sem assinatura (`/insecure/...`) | 403 |
| Memória | SeaweedFS ~250 MB, imgproxy ~90 MB |

**Decidido com o humano:**
- **Variações sob demanda pelo imgproxy**, com URL assinada pelo Catalog. Nada de worker Kafka para imagens.
- **Upload só em anúncio em Rascunho**: o produto nasce como rascunho e as fotos vão direto para a chave final
  `{productId}/{hash}.{ext}`. A regra de `tmp/` fica só como rede de segurança. Isso puxa o status *Rascunho*
  (parte da fase E) para dentro da fase C.
- **Limites mantidos**: até 8 fotos, 10 MB cada, jpeg/png/webp, mínimo 600×600. Tamanho e tipo conferidos na
  confirmação (HEAD + apagar se fora do limite), porque o PUT pré-assinado não garante tamanho.

**Para o ticket de implementação (fase C):**
- Não repetir o bucket na chave (o protótipo gerou `s3://products/products/...`): bucket `media` (ou `products`) + chave `{productId}/{hash}`.
- Ler largura/altura sem decodificar a imagem inteira com biblioteca vulnerável: o `SixLabors.ImageSharp` 3.1.12
  (último 3.1.x) acusou 3 alertas altos e 2 moderados no restore. Ou atualizar para uma versão corrigida, ou ler só o cabeçalho.
- Se um dia quiser limitar tamanho já no upload: POST pré-assinado com `content-length-range` (não testado no SeaweedFS).

## Fase C, grilling de 2026-12-01

Decidido com o humano (glossário: Rascunho, Publicado, Foto, Capa, Variação de foto; ADR-009):

- **Status do Product**: `Draft` → `Published`, publicar é só de ida (o `Paused` fica para a E). O termo do domínio
  continua sendo Product.
- **Rascunho é invisível**: fora de `GET /products`; `GET /products/{id}` dá 404 para quem não é o dono; o Cart recusa
  (já consulta o Catalog sem o token); a reserva de estoque do `order.placed` recusa Rascunho (`stock.rejected`).
- **`POST /products` sempre cria Rascunho**, e entra `POST /products/{id}/publish`. `Publish()` exige ≥ 1 Foto. As
  invariantes "de venda" ficam no publicar: os Atributos obrigatórios da T-029 serão conferidos ao publicar, não ao criar.
- **`DELETE /products/{id}`** só em Rascunho e só para o dono, apagando as Fotos no storage.
- **Upload**: `POST /products/{id}/photos/uploads` `{contentType,size}` → `{uploadId, uploadUrl}` (já recusa tipo,
  tamanho e 8 Fotos); PUT direto em `tmp/{productId}/{uuid}`; `POST /products/{id}/photos` `{uploadId}` confirma
  (HEAD, limites, ≥ 600×600, hash), copia para `products/{productId}/{hash}.{ext}` e apaga o tmp. Mesma foto
  duas vezes devolve a Foto existente; o limite de 8 é conferido de novo na confirmação.
- **Bucket `media`**, prefixo por dono (espaço para `stores/` na fase F).
- **PUT direto no SeaweedFS; imagens pelo Gateway em `/img/**`** (`Cache-Control: immutable`).
- **Resposta**: `images: [{ id, width, height, urls: { thumb, card, large } }]` (160 / 400 / 1200, webp/avif
  automático), assinadas pelo Catalog e sem validade. `imageUrls` sai do contrato e o formulário deixa de aceitar URL.
- **Sem migração de dados**: a coluna `ImageUrls` cai, entra `ProductImages`; os produtos que já existem viram `Published`.
- **Fotos só em Rascunho**: enviar, remover (apaga o objeto na hora) e tornar Capa (`Position` 0). Editar Fotos de
  Publicado e arrastar para reordenar ficam para a E.
- **Dimensões**: `SixLabors.ImageSharp` 4.1.4 (`Image.Identify`); os alertas param em 3.2.0 / 4.1.2.
- **Front**: formulário → Rascunho → `/vender/{id}/fotos` → Publicar; lista mínima "Seus rascunhos"
  (`GET /products/mine?status=draft`), embrião do "Meus anúncios" da E.
- **Infra**: `seaweedfs` + `imgproxy` + `media-init` (bucket, CORS, ciclo de vida do `tmp/`; sai como o `kafka-init`).
  Credenciais e chave/sal no `.env`. Testes de integração do Catalog com SeaweedFS real (Testcontainers); imgproxy só no E2E.
- **k6 dentro do Docker**: PUT para `seaweedfs:8333` com `Host: localhost:8333` forçado (a SigV4 confere o Host).
  Plano B: reaproveitar uma Foto enviada por um passo no host.
- **Fatias T-032**: a) bala traçadora (status, upload, `ProductImages`, imgproxy, `/img/**`, Capa no cartão, 1 foto);
  b) regras (limites, repetida, remover, Capa, descartar, defesa na reserva); c) telas (Fotos, galeria, Seus
  rascunhos, E2E); d) clientes (seed pela API sem `public/demo/fotos`, k6, E2E).
