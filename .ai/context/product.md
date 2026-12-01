# Produto

## Visão
Marketplace multi-vendedor: vendedores cadastram produtos, compradores montam um carrinho com itens
de vários vendedores e fecham um pedido. A plataforma intermedia a venda (e, no futuro, fica com uma comissão).

**Marca: Achado** ("que achado!" = coisa boa por bom preço). É o nome que o usuário vê; "Marketplace" continua
o nome técnico do repositório e dos serviços. Projeto de portfólio: sem registro de domínio nem de marca.

> **Nicho: A DEFINIR.** Enquanto não for escolhido, o domínio é genérico ("produto").
> Quando for definido, atualize este arquivo e registre a decisão em `decisions/`.

## Personas
> **Uma conta só** (T-019): toda conta compra; vender é um perfil que a pessoa ativa em "Minha conta" →
> "Começar a vender". Os papéis abaixo são capacidades da mesma conta, não tipos de conta diferentes.

- **Comprador (Buyer):** toda conta. Navega, adiciona ao carrinho, finaliza o pedido, acompanha os pedidos.
- **Vendedor (Seller):** contas com o perfil de vendedor ativo. Cadastra e gerencia produtos e estoque, vê os
  pedidos que contêm seus itens. Continua podendo comprar.
- **Admin:** (pós-MVP) modera vendedores e produtos.

## Fluxo do MVP (objetivo inicial)
**usuário → produto → carrinho → pedido**
1. A pessoa se cadastra e faz login (JWT). Para vender, ativa o perfil de vendedor na própria conta.
2. O vendedor cadastra um produto (nome, descrição, preço, estoque).
3. O comprador lista e vê produtos e adiciona ao carrinho.
4. O comprador faz checkout → pedido criado com snapshot dos preços → estoque baixado → carrinho limpo.
5. O comprador vê "meus pedidos" com o status de cada um.

## Fora do MVP (ideias futuras)
Pagamento real e split de comissão · avaliações · busca avançada · painel do vendedor ·
disputas · notificações · imagens de produto.

## Glossário
| Termo | Significado |
|---|---|
| Seller / Vendedor | Conta com o perfil de vendedor ativo (papel `Seller` no token); dona de produtos |
| Loja | A apresentação pública de um Seller: nome, descrição e logo, com página própria. Exatamente uma por Seller, nomeada ao ativar o perfil de vendedor |
| Avaliação | Nota de 1 a 5 estrelas, com texto opcional, que um Buyer dá a um Product que comprou |
| Reputação | Nota da Loja, calculada a partir das Avaliações dos produtos dela; não é avaliada à parte |
| Buyer / Comprador | Toda conta (papel `Buyer` sempre presente); dona de carrinho e pedidos |
| Product | Item à venda de um Seller. Preço em `Money` (decimal + moeda BRL). Nasce Rascunho e só é vendido depois de Publicado |
| Rascunho (`Draft`) | Product que o Seller ainda está montando: só o dono o vê, não aparece na vitrine nem pode ir para carrinho ou pedido. É só nele que se mexe nas Fotos |
| Publicado (`Published`) | Product à venda: aparece na vitrine e pode ser comprado. Publicar exige ao menos uma Foto e não tem volta para Rascunho |
| Foto | Imagem de um Product enviada pelo Seller (até 8). A primeira é a Capa, que representa o Product na vitrine. Trocar uma Foto é apagar e enviar outra; ela nunca muda depois de enviada |
| Variação de foto | Versão de uma Foto num tamanho fixo (miniatura, cartão, ampliada), gerada sob demanda e sem os metadados pessoais do arquivo original |
| Departamento | Primeiro nível da árvore do catálogo (ex.: Celulares). Agrupa Categorias; não recebe Product |
| Categoria | Folha da árvore (ex.: Celulares › Smartphones). Todo Product está em exatamente uma; ela define a Ficha técnica |
| Atributo | Característica que uma Categoria pede ao anunciar (ex.: Memória RAM), com tipo e, se for lista, opções. Uma Categoria herda os atributos do seu Departamento |
| Ficha técnica | Valores dos Atributos de um Product. O que a Categoria não cobre fica em "Outras especificações", texto livre |
| Faceta | Atributo usado como filtro da busca, mostrado com a contagem de produtos de cada opção |
| Cart | Carrinho de um Buyer. Um carrinho ativo por Buyer |
| Checkout | Ação de transformar o carrinho em pedido |
| Endereço | Endereço salvo de um Buyer (destinatário, CEP, rua, número, complemento, bairro, cidade, UF). Um Buyer tem vários; um é o padrão. Fica Verificado, Não verificado (o CEP ainda não pôde ser conferido) ou Com pendência (o CEP não existe ou não bate com cidade/UF): um Endereço com pendência não pode ser usado em checkout novo |
| Notificação | Aviso dentro do site para uma conta, com link para o que precisa de atenção (ex.: Endereço com pendência); lida ou não lida |
| Endereço de entrega | Cópia do Endereço escolhido no Checkout, guardada no Order. Editar ou apagar o Endereço depois não muda o pedido |
| Frete | Valor e prazo de entrega de um Shipment, definidos no Checkout pela Região de frete do CEP de destino; grátis quando o subtotal daquele Seller atinge o mínimo |
| Região de frete | Faixa de CEPs de destino (pelo 1º dígito) com um valor e um prazo de Frete |
| Order | Pedido; guarda **snapshot** de nome e preço dos itens no momento do checkout |
| OrderStatus | `Pending` → `AwaitingPayment` → `Confirmed`; `Pending` → `Rejected` (faltou estoque); `AwaitingPayment` → `Cancelled` (pagamento não feito no prazo). A entrega anda por Shipment, não pelo pedido |
| Pagamento | A cobrança do total de um Order (itens + Fretes), uma só mesmo com vários Sellers. Tem prazo: vencido sem aprovação, o pedido é cancelado e o estoque volta |
| Tentativa de pagamento | Cada vez que o Buyer clica em "Pagar". Pode ser aprovada ou recusada; uma recusa não cancela o pedido, só permite tentar de novo dentro do prazo |
