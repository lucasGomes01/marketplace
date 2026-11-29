# 05 — Endereço, frete e pagamento simulado

Type: grilling
Status: resolved
Blocked by: —

## Pergunta
Quanto de "checkout real" entra, sem custo e sem dinheiro de verdade?

## A decidir
- Endereço com ViaCEP (grátis, sem chave) guardado no Users ou no pedido.
- Frete: regra simples (grátis acima de R$ X, valor fixo por região do CEP) — onde mora a regra.
- Pagamento: Pix simulado na própria plataforma (QR fake + "simular pagamento") ou Mercado Pago em modo teste (I-02).
- Novo status do pedido (`AwaitingPayment` antes de `Confirmed`?) e o evento correspondente.

## Answer

Decidido com o humano em 2026-11-29 (grilling em cinco rodadas). O porquê do serviço novo está no **ADR-008**. Termos
novos no glossário: Endereço, Endereço de entrega, Frete, Região de frete, Pagamento, Tentativa de pagamento e o
ciclo novo de OrderStatus. Ainda não virou `T-NNN`: a fase G sai em duas entregas (G1, G2), com tickets criados
quando ela for puxada para o backlog.

**Fatos do código que pesaram:** `POST /cart/checkout` não tem corpo e esvazia o carrinho na mesma transação do
`cart.checked-out`. O Catalog reserva o estoque logo ao receber `order.placed`. `Confirm`/`Reject` do Orders não
publicam evento. O vendedor só vê pedidos `Confirmed` e o Shipment só anda com o pedido `Confirmed`. O Users não
guarda endereço. O produto tem peso e dimensões opcionais.

### Endereço (Users)
1. **Endereços salvos no Users**: vários por conta, um padrão (destinatário, CEP, rua, número, complemento, bairro,
   cidade, UF). O **pedido guarda uma cópia** (Endereço de entrega), igual ao snapshot de preço. Editar ou apagar
   depois não muda pedido feito.
2. **ViaCEP no navegador** para preencher o formulário, e **também no servidor**: o Users confere ao salvar
   (`ICepLookup`, trocado por um falso nos testes). CEP inexistente → `400`. Cidade e UF vêm do ViaCEP. Rua e bairro
   vêm dele quando ele tiver (CEP geral de cidade não tem).
3. **ViaCEP fora do ar** (ou mais de 2 s): o Endereço é salvo como **Não verificado** e já pode ser usado no
   checkout. Uma rotina do Users tenta de novo a cada 15 min, com espera crescente. Se o CEP existe e bate com
   cidade e UF, vira **Verificado**. Se não existe ou não bate, vira **Com pendência**: gera uma **Notificação**
   ("Revise o endereço Casa: o CEP … não confere"), ganha aviso em "Meus endereços" e **não pode ser usado em
   checkout novo** até ser corrigido.
4. **Notificação dentro do site, no Users**: sino no cabeçalho com contador de não lidas. Cada uma tem título,
   texto, link e data de leitura. O modelo é genérico, mas por enquanto só a pendência de endereço gera notificação.
   E-mail (Mailpit) e um serviço `Notifications` próprio ficam para quando houver mais tipos.
5. **O checkout manda `addressId`**: `POST /cart/checkout { addressId }`, e o Cart busca o endereço no Users por HTTP
   interno. Assim o endereço é sempre salvo, validado e do próprio comprador, e o Cart recusa um endereço com
   pendência. O endereço completo vai num campo novo (compatível) do `cart.checked-out`. Custo aceito: o checkout
   passa a depender do Users estar no ar.

### Frete (Cart)
6. **A regra mora no Cart** (`ShippingPolicy`, uma função pura com a tabela em configuração). A tela do carrinho
   consulta `GET /cart/shipping-quote?cep=`. No checkout, o Cart recalcula e manda **o frete por vendedor** no
   `cart.checked-out`. O Orders só guarda `ShippingCost` e o prazo em cada `Shipment`.
7. **A regra é por vendedor**: **frete grátis** quando o subtotal daquele vendedor chega a **R$ 199**. Abaixo disso,
   valor e prazo fixos pela **Região de frete** (1º dígito do CEP de destino). Ficam fora: peso, dimensões e o CEP
   de origem.

   | Região | 1º dígito | Estados | Frete | Prazo |
   |---|---|---|---|---|
   | 1 | 0, 1 | SP | R$ 12,90 | 2 a 4 dias úteis |
   | 2 | 2, 3 | RJ, ES, MG | R$ 16,90 | 3 a 5 dias úteis |
   | 3 | 8, 9 | PR, SC, RS | R$ 19,90 | 4 a 6 dias úteis |
   | 4 | 4, 5, 7 | BA a RN, Centro-Oeste, TO, RO | R$ 24,90 | 5 a 8 dias úteis |
   | 5 | 6 | CE, PI, MA e Norte | R$ 29,90 | 7 a 10 dias úteis |
8. **Totais**: `Order.Total` = itens + soma dos Fretes. O vendedor vê o subtotal dele e o frete do envio dele.
   É **um Pagamento só**, pelo total do pedido, mesmo com vários vendedores.

### Pagamento (microsserviço Payments, ADR-008)
9. **O 5º serviço, `Payments`, em .NET 10**, com o banco `PaymentsDb` no mesmo SQL Server, a porta **5005** e a rota
   `/api/payments` no gateway. Reaproveita outbox, consumidor, `Result` e Testcontainers dos outros serviços .NET.
   Mercado Pago em modo teste (I-02) continua como ideia futura, atrás de um `PaymentGateway` trocável.
10. **Primeiro reserva, depois cobra.** `Pending` → (`stock.reserved`) → **`AwaitingPayment`** → (`payment.approved`)
    → **`Confirmed`**. `Rejected` continua sendo "faltou estoque". O novo **`Cancelled`** é "pagamento não feito no
    prazo". `RejectionReason` vira um `Reason` geral. `Confirmed` continua significando "pode separar e enviar",
    então Shipments e a tela do vendedor não mudam de regra.
11. **Saga e tópicos novos**:
    - `order.awaiting-payment` (Orders → Payments) `{ orderId, buyerId, amount, currency }`: cria o Pagamento
      (com prazo e BR Code).
    - `payment.approved` (Payments → Orders) `{ orderId, paymentId, method, approvedAt }`: o pedido vai a `Confirmed`.
    - `payment.declined` (Payments → ainda sem consumidor): fica para o painel e as notificações.
    - `payment.expired` (Payments → Orders): o pedido vai a `Cancelled`.
    - `order.cancelled` (Orders → Catalog) `{ orderId, reason, items: [{productId, quantity}] }`: o Catalog
      **devolve a reserva** (de forma idempotente).
    Não haverá `order.confirmed` enquanto nada o consumir.
12. **O prazo é do Payments** (30 min, configurável; o compose de demo pode baixar para ver a expiração). Aprovar e
    expirar são decididos no mesmo lugar, então não existe pagamento aprovado de pedido cancelado e não é preciso
    estorno.
13. **Pix e cartão, os dois simulados.** **Pix**: BR Code "copia e cola" de verdade no formato (EMV com CRC16 e
    chave fictícia), QR Code desenhado no front e contador de expiração. **Cartão**: número, nome, validade e CVV,
    validação de Luhn e bandeira reconhecida pelo número (Visa, Mastercard, Elo). **Número e CVV nunca são
    gravados**, só a bandeira e os 4 últimos dígitos. Parcelamento em **1 a 6x sem juros** (grava só o número de
    parcelas). Aviso na tela: "Ambiente de demonstração: não use um cartão real."
14. **"Pagar" decide sozinho, sem botão de simular**: `POST /payments/{id}/attempts` responde `202` e a tela mostra
    "Processando…". Depois de **1 a 3 s** (aleatório), o Payments aprova ou recusa: **5% de recusa**, configurável em
    `Payments:DeclineRate`, com o motivo sorteado entre alguns legíveis ("Saldo insuficiente", "Cartão recusado pelo
    emissor"). Testes, E2E e seed fixam a taxa (0, ou 1 para testar a recusa).
15. **Uma recusa não cancela o pedido**: grava uma Tentativa de pagamento `Declined`, o pedido segue
    `AwaitingPayment` e o comprador pode tentar de novo até o prazo vencer.
16. **O carrinho continua sendo esvaziado no checkout.** O pedido cancelado mostra **"Comprar novamente"**, que
    recoloca os itens no carrinho (pela API que já existe, com o preço atual). O Cart continua sem consumir eventos.

### Telas
17. **Carrinho** agrupado por Loja, com o Frete e o prazo de cada grupo e a barra "Faltam R$ X para frete grátis
    desta loja". O CEP vem do Endereço padrão ou é digitado só para consultar.
18. **`/checkout`** numa página: Endereço de entrega (escolher um salvo ou cadastrar com ViaCEP) → Resumo →
    "Finalizar pedido".
19. **Página do pedido**: "Reservando estoque…" → Pagamento com as abas **Pix** e **Cartão** → "Pagar" →
    "Processando…" → aprovado (linha do tempo dos envios) ou recusado (motivo e "Tentar novamente"). Também dá para
    pagar depois em "Meus pedidos", dentro do prazo. O pedido cancelado mostra o motivo e "Comprar novamente".

### Entregas da fase G
- **G1 — Endereço e Frete**: Endereços, verificação posterior, pendência e Notificação no Users; `ShippingPolicy` e
  cotação no Cart; checkout com `addressId`; Endereço de entrega e Frete por Shipment no Orders; telas de carrinho,
  checkout e "Meus endereços". O pedido ainda vai direto a `Confirmed`.
- **G2 — Payments**: serviço novo; `AwaitingPayment` e `Cancelled` no Orders; devolução da reserva no Catalog; os 5
  tópicos (no `kafka-init` e em `.ai/context/events.md`); Pix e cartão simulados; página de pagamento; painel no
  Grafana. **Depende da G1**, porque o valor do Pagamento inclui o Frete.

**Fora daqui:** Mercado Pago/Stripe de verdade e split para o vendedor (I-02), estorno, cancelamento pelo comprador
(I-14), rastreio (I-15), frete por peso ou por CEP de origem, e-mails (Mailpit).
