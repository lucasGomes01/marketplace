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
