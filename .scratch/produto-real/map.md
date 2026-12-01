# Mapa — "produto real": parecer de verdade e encantar nos prints

Pedido do humano em 2026-11-28: deixar o projeto com cara de produto que poderia ser usado de fato, com uma
aparência que encanta, para divulgar prints do resultado final. Pontos pedidos: armazenamento de imagens como o
mercado faz (sem custo), categorias + especificações dinâmicas em tabelas, análise geral do que falta, visual,
nome e logo. Parte de I-13 (imagens) e I-16 (identidade "achado").

Formato de wayfinding de `docs/agents/issue-tracker.md`: decisões em aberto viram arquivos em `issues/`;
o que vira trabalho de verdade vira `T-NNN` em `.ai/tasks/`.

---

## Notes — o retrato de hoje

O que já existe é forte por dentro (microsserviços, Kafka com outbox, Go, observabilidade, carga, E2E) e fraco
justamente no que aparece num print:

| Visto na tela / no banco | Por que atrapalha os prints |
|---|---|
| A vitrine lista produtos `"Carga navegação 1792116122025 #19"` — o banco do compose é o mesmo dos testes de carga | Nenhum print sai bom com dados de teste. **É o bloqueio nº 1** |
| Nenhuma foto: `imageUrls` é só URL digitada; sem upload | Marketplace sem foto não encanta |
| Categorias: lista fixa de 14 códigos no código (`ProductCategories`) + nomes no front; ficha técnica = 20 pares nome/valor livres em JSON | Sem filtro por especificação; o vendedor digita "Memória"/"memoria"/"RAM" |
| Tema escuro por seguir o sistema, departamentos em lista de texto, ícones feitos à mão | Visual de painel técnico, não de loja |
| O vendedor não edita, não pausa, não vê "meus anúncios" | Fluxo de vendedor parece incompleto |
| O Users não expõe perfil público: sem nome de loja, sem reputação | Cartão do vendedor vazio |
| Sem endereço, sem frete, sem pagamento: checkout é um botão | O momento mais "real" da compra não existe |
| Nome "Marketplace" | Não dá para divulgar algo sem nome |

## Notes — imagens: como o mercado faz, sem custo

**Padrão de mercado** (Mercado Livre, Shopify, Amazon, todos parecidos):

1. **Object storage** (S3 ou compatível), nunca o banco nem o disco do serviço. O banco guarda só a **chave**.
2. **Upload direto do navegador** com **URL pré-assinada** emitida pela API: o arquivo não passa pela API nem pelo
   Gateway. A política assinada limita tipo (`image/jpeg|png|webp`) e tamanho (ex.: até 10 MB).
3. **Confirmação**: o navegador avisa a API, que confere o objeto (HEAD: existe, tamanho, tipo) antes de ligá-lo
   ao produto. Uploads órfãos somem por regra de ciclo de vida do bucket (prefixo `tmp/`, 1 dia).
4. **Variações sob demanda**: um serviço de imagem gera o tamanho e o formato pedidos na URL
   (`/w:400/webp/...`), tira os metadados (EXIF com GPS da casa do vendedor!) e uma CDN guarda o resultado.
   É o modelo de Cloudinary, imgix e do CDN da Shopify.
5. **Chaves imutáveis** (`products/{productId}/{hash}.jpg`) + `Cache-Control: immutable`: trocar a foto = chave nova.

**Escolhas sem custo:**

| Peça | Local (compose) | Se um dia for para a nuvem |
|---|---|---|
| Object storage | **SeaweedFS** (S3 compatível, um container, tem painel) — ou Garage / RustFS | **Cloudflare R2**: 10 GB, 1 mi de escritas e 10 mi de leituras por mês grátis e **sem custo de saída** |
| Variações | **imgproxy** (código aberto, um container, lê do S3, assina URLs, webp/avif automático, tira EXIF) | o mesmo imgproxy atrás do cache da Cloudflare |
| SDK | `AWSSDK.S3` no Catalog com `ServiceURL` + `ForcePathStyle` | só muda a configuração |

> ⚠️ **A I-13 cita MinIO — não usar.** A edição comunitária parou de publicar imagens Docker em out/2025, entrou em
> modo manutenção em dez/2025 e o repositório foi arquivado em 2026. Daí a troca por SeaweedFS (decisão em `issues/02`).

Armadilha conhecida: a URL pré-assinada é assinada com o host. Gerada com `http://seaweedfs:8333` (nome interno do
Docker) ela não abre no navegador. Precisa de um endpoint público separado na configuração (`Storage:PublicUrl`).

Modelo no Catalog: tabela `ProductImages (Id, ProductId, Key, Position, Width, Height, CreatedAt)` substituindo a
lista `ImageUrls` em JSON (com migração dos dados atuais). O front monta a URL do imgproxy a partir da chave
(assinada pelo Catalog na resposta, para ninguém usar o imgproxy como redimensionador grátis da internet).

## Notes — categorias e especificações dinâmicas

**Padrão de mercado** (Mercado Livre é a referência pública: a API dele expõe exatamente isso): **árvore de
categorias**, e cada categoria folha tem uma **lista de atributos** com tipo, unidade, obrigatoriedade e valores
permitidos. O formulário do anúncio é montado a partir dessa lista, e os mesmos atributos viram os **filtros**
da busca com contagem ("Armazenamento: 128 GB (34)").

**Tabelas no CatalogDb:**

```
Categories           Id, ParentId?, Slug, Name, Position, IsActive          ← árvore (Celulares › Smartphones)
AttributeDefinitions Id, Code, Name, DataType, Unit?, GroupName, HelpText?  ← "Memória RAM", Number, "GB", grupo "Memória"
AttributeOptions     Id, AttributeId, Code, Label, Position                 ← valores de listas (Cor: Preto, Azul…)
CategoryAttributes   CategoryId, AttributeId, IsRequired, IsFilterable, Position   ← herdados pelas subcategorias
ProductAttributeValues ProductId, AttributeId, OptionId?, TextValue?, NumberValue?, BoolValue?
```

- `DataType`: `Text`, `Number` (com unidade), `Boolean`, `Option` (uma), `Options` (várias).
- Valores **tipados**, não string: dá para filtrar faixa ("Tela de 6 a 6,7 pol.") e indexar
  `(AttributeId, OptionId)` e `(AttributeId, NumberValue)` para as contagens dos filtros.
- Atributos herdados: `Marca` e `Modelo` ficam na raiz, `Voltagem` em Eletrodomésticos, e assim por diante.
- A ficha livre de hoje continua como "Outras especificações" (o que a categoria não cobre).
- Mudança de esquema não invalida produto antigo: obrigatoriedade só vale ao criar/editar.

**API:**
- `GET /categories` (árvore; cacheada no gateway como a vitrine)
- `GET /categories/{slug}/attributes` (o "esquema do formulário", já com os herdados e as opções)
- `POST/PUT /products` valida os valores contra o esquema da categoria (no domínio: um `AttributeSchema` que valida)
- `GET /products?category=smartphones&attr.armazenamento=128gb&attr.cor=preto` devolve também
  `facets: [{ attribute, options: [{ code, label, count }] }]`

**Quem cadastra categorias e atributos?** Ainda não existe Admin. Proposta: um arquivo de semente versionado
(`catalog-seed/categories.json`) aplicado na subida, e a tela de admin fica para depois. Decisão em `issues/03`.

**Fora daqui (idea):** variações com estoque próprio (mesmo anúncio em Preto/Azul, P/M/G). Mexe em Cart, Orders e
na reserva de estoque — é outra fase inteira.

## Notes — o que falta para parecer produto de verdade (por impacto nos prints)

**Essencial (sem isso o print não convence)**
1. **Dados de demonstração**: ~80 produtos reais em 8–10 categorias, 5–6 lojas com nome, fotos com licença livre
   (Unsplash/Pexels), avaliações, pedidos em vários status. Um comando `seed-demo` e um **banco separado para carga**.
2. **Identidade + sistema visual** (I-16): nome, logo, cores, Inter, ícones lucide, **tema claro como padrão**.
3. **Fotos de verdade** (upload, galeria, zoom).
4. **Categorias em árvore + especificações dinâmicas + filtros com contagem.**

**Esperado num marketplace (a falta é notada)**
5. **Meus anúncios**: editar, pausar, repor estoque, duplicar. Anúncio em rascunho (resolve também o upload antes de publicar).
6. **Loja do vendedor**: nome da loja, logo, página pública, "vendido por". Exige perfil público no Users.
7. **Avaliações** do produto (estrelas + distribuição) — I-04.
8. **Endereço com CEP (ViaCEP)**, frete simples por regra (grátis acima de X, tabela por região) e
   **pagamento simulado**: Pix com QR Code e "aprovar pagamento" de mentira, ou Mercado Pago em modo teste (I-02).
9. **Painel do vendedor** com vendas do mês, ticket médio e gráfico (I-03) — rende ótimos prints.
10. **Favoritos e "vistos recentemente"** (no navegador basta para começar).

**Acabamento que encanta**
11. Busca sem acento e sem diferenciar maiúsculas ("eletronico" acha "Eletrônico"), com sugestões ao digitar.
12. URLs amigáveis (`/p/iphone-15-128gb-preto-01a1…`), título e imagem de compartilhamento por produto.
13. E-mails de pedido (confirmado, enviado) com **Mailpit** no compose — mostra a mensageria virando algo visível.
14. Esqueletos de carregamento, avisos rápidos, estados vazios ilustrados, 404 com busca, mobile caprichado.

**Para divulgar**
15. **Prints reproduzíveis**: um script Playwright que sobe com o seed de demo e tira os prints (claro, escuro,
    celular) de cada tela para o README. Reaproveita o projeto `e2e/`.
16. README com prints, um GIF do fluxo compra → envio e o diagrama da arquitetura (os dois lados: produto e engenharia).

**Fica para depois:** variações, admin/moderação, cancelamento (I-14), rastreio (I-15), chat, cupons, deploy público.

## Notes — nome e logo

Rascunhos em [`logos.html`](logos.html) (abrir no navegador). Três direções:

- **achado** (recomendado, já é a visão da I-16): "que achado!" = coisa boa por bom preço. A etiqueta com lupa liga
  busca e preço. Ponto fraco: "achadinhos" é muito usado por páginas de afiliados, então o símbolo precisa andar junto.
- **praça**: a praça do comércio, várias bancas num lugar só. Fala de multi-vendedor; mais calorosa, menos de preço.
- **mascate**: o vendedor ambulante brasileiro. Raro e memorável, puxa para o vendedor independente; menos óbvio para quem compra.

**Escolhido: achado** — ver Decisions so far.

## Decisions so far

- Imagens: object storage S3-compatível + upload direto por URL pré-assinada + imgproxy; banco guarda só a chave.
  **Não** usar MinIO (projeto comunitário encerrado).
- Especificações: modelo relacional tipado (EAV com colunas por tipo), não um JSON por categoria — porque os
  filtros com contagem precisam de índice por atributo/valor. *(Confirmado em `issues/03`, ADR-006.)*
- A ficha livre atual vira "Outras especificações"; nada é perdido.
- [Armazenamento e processamento de imagens](issues/02-armazenamento-imagens.md): protótipo confirmou SeaweedFS +
  upload pré-assinado + imgproxy (variações sob demanda, sem EXIF). Upload só em anúncio em **Rascunho**; até 8 fotos de 10 MB, mín. 600×600.
- [Nome e logo](issues/01-nome-e-logo.md): **Achado**, só como marca (o código continua "Marketplace"); cores da
  I-16; etiqueta com lupa + versão reduzida para ícone, desenhada em SVG pelo agente na fase B. Portfólio: sem domínio/INPI.
- [Categorias em árvore e especificações dinâmicas](issues/03-especificacoes-dinamicas.md): 2 níveis
  Departamento › Categoria vindos de semente versionada; EAV tipado (ADR-006); facetas `Option`/`Boolean` + Marca com
  contagem disjuntiva; busca CI_AI; os 14 códigos viram Departamentos com "Outros". Virou T-029 + T-029b.
- [Perfil público da loja](issues/04-perfil-publico-da-loja.md): Loja 1:1 no Users (nome ao ativar, slug fixo),
  copiada no Catalog por `seller.store-updated`; Avaliação só de produto, no Catalog, liberada pelo Delivered do Orders
  (evento ganha `productIds`); Reputação calculada. Logo pelo upload da fase C (F depende de C). ADR-007.
- [Endereço, frete e pagamento](issues/05-checkout-endereco-pagamento.md): Endereços salvos no Users (ViaCEP também no
  servidor; se cair, reverifica depois e gera pendência + Notificação) com cópia no pedido; frete por vendedor no Cart
  (grátis ≥ R$ 199, senão por região do CEP); **Payments como 5º serviço**, dono do prazo do Pagamento, com Pix e cartão
  simulados que aprovam ou recusam sozinhos (5%). Pedido `AwaitingPayment` → `Confirmed` | `Cancelled`, estoque
  devolvido. Fase G dividida em G1/G2. ADR-008.
- [Dados de demonstração](issues/06-dados-de-demo.md): sem banco separado para a carga, e sim `seed-demo --reset`
  (derruba os 4 bancos e semeia); semente em Node pela API; fotos WebP no repositório com créditos; construída já, a
  partir de `demo/catalogo.json` no formato de C/D (só o carregador muda depois). Virou T-030.
- [Fase B, identidade e sistema visual](issues/01-nome-e-logo.md#fase-b-grilling-de-2026-12-01): só a fundação
  (as telas mudam pela troca de tokens; layout e cabeçalho novos ficam para a I). Tokens semânticos claro/escuro com
  teste de contraste AA; cores, cantos, sombras e fonte migram já, espaçamentos na I. Inter (`@fontsource-variable`),
  `lucide-react`, botão/campo/foco únicos; tema Claro/Escuro, claro na 1ª visita, no `localStorage`. Logo: símbolo à
  mão + palavra em contornos, aprovado numa prévia; kit sem imagem de compartilhamento. Virou T-031 (fatias a–f).
- [Fase C, imagens e Rascunho](issues/02-armazenamento-imagens.md#fase-c-grilling-de-2026-12-01): o Product nasce
  `Draft`, e `publish` (só de ida, exige ≥ 1 Foto) o põe à venda; Rascunho invisível para quem não é o dono, e descartável.
  Upload em `tmp/` + confirmação que copia para `products/{id}/{hash}` no bucket `media`; imagens pelo Gateway `/img/**`
  em 3 variações assinadas (`images` substitui `imageUrls`, sem migrar dados). `media-init` como o `kafka-init`; seed, k6
  e E2E sobem fotos pelo fluxo real. ADR-009. Vira T-032 (fatias a–f).

## Fog — fases propostas (ordem sugerida)

Cada fase entrega backend **e** tela, como o resto do backlog.

| Fase | Entrega | Depende |
|---|---|---|
| A | **Dados de demo** (`seed-demo --reset`, lojas, fotos licenciadas) → **T-030** | `06` ✅ |
| B | **Identidade e sistema visual** (logo "achado" em 4 versões, tokens, Inter, lucide, tema claro/escuro com botão) → **T-031** | `01` ✅ |
| C | **Imagens** (SeaweedFS + imgproxy + upload pré-assinado + `ProductImages`) + status *Rascunho* do produto → **T-032** | `02` ✅ |
| D | **Categorias em árvore + especificações dinâmicas + filtros com contagem** → **T-029** / **T-029b** | `03` ✅ |
| E | **Anúncio em etapas + Meus anúncios** (editar, pausar, repor; o *Rascunho* nasce na fase C) | C, D |
| F | **Loja do vendedor + avaliações** (perfil no Users, cópia no Catalog, avaliação liberada pelo Delivered) | `04` ✅, C |
| G1 | **Endereço e Frete**: Endereços no Users (ViaCEP, pendência, Notificação), frete por vendedor no Cart, checkout com `addressId` | `05` ✅ |
| G2 | **Payments** (5º serviço .NET): `AwaitingPayment`/`Cancelled`, saga com devolução de estoque, Pix e cartão simulados | G1, ADR-008 |
| H | **Painel do vendedor** | F |
| I | **Redesign tela a tela** (I-16) + prints automáticos + README de divulgação | B..H |

A fase A pode ir já: sozinha, ela melhora todos os prints de hoje.

**Névoa ainda sem ticket:** histórico de pedidos com datas espalhadas no passado para o painel do vendedor (fase H).
A semente da T-030 cria tudo pela API, então tudo nasce "agora". Rever quando a H for especificada (relógio
injetável no Orders? backfill só para demo?).
