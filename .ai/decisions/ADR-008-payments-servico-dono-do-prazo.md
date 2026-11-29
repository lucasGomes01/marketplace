# ADR-008 — Payments como 5º microsserviço, dono do prazo do Pagamento

- **Data:** 2026-11-29
- **Status:** aceita (decidida em `.scratch/produto-real/issues/05`; implementação na fase G2 do mapa "produto real")

## Contexto
O checkout hoje é um botão: o pedido nasce `Pending`, o Catalog reserva o estoque e o pedido vira `Confirmed` sem
pagamento. Para parecer produto de verdade, o comprador precisa pagar (Pix ou cartão), sem custo e sem dinheiro de
verdade. Isso vale para os testes também: o pagamento é simulado, aprova ou recusa sozinho (5% de recusa) e tem prazo.
Se o prazo vence, o pedido é cancelado e o estoque volta.

O pagamento cabia dentro do Orders, que já é dono do pedido.

## Decisão
1. **Um serviço novo, `Payments`** (.NET 10, `PaymentsDb`, outbox como no ADR-005), dono do Pagamento e das
   Tentativas de pagamento. O provedor fica atrás de um `PaymentGateway`; a única implementação é o simulador.
2. **Saga por eventos** entre Orders, Payments e Catalog: `order.awaiting-payment` → `payment.approved` |
   `payment.expired` (e `payment.declined`, informativo) → `order.cancelled`, que devolve a reserva de estoque.
3. **O prazo do Pagamento é do Payments, não do Orders.** Aprovar e expirar são decididos no mesmo banco, então os
   dois nunca acontecem juntos.

## Alternativas consideradas
- **Pagamento dentro do Orders** (um pacote `payment` com o simulador): aprovação e confirmação numa transação só,
  sem tópicos novos e com bem menos código. Foi recusada porque o projeto é de portfólio, e uma saga entre serviços
  (reserva → cobrança → confirmação ou devolução) é justamente o que ele quer mostrar. Também deixa o lugar pronto
  para um provedor real (I-02) sem mexer no Orders.
- **Payments em Go**, como o Orders: o padrão do repositório é .NET com um serviço Go, e outbox e consumidor .NET
  são mais fáceis de reaproveitar.
- **Prazo no Orders**, com uma varredura de `AwaitingPayment` vencidos: criaria uma corrida entre o
  `payment.approved` em trânsito e o cancelamento por prazo, que levaria a pagamento aprovado de pedido cancelado
  e exigiria estorno.
- **Cobrar antes de reservar o estoque**: se faltasse estoque, um pagamento já feito precisaria ser estornado.

## Consequências
- (+) Saga de verdade, visível no Kafka UI e no trace do Grafana, e uma porta pronta para Mercado Pago ou Stripe.
- (+) Orders continua sem saber de Pix e de cartão: só reage a `payment.approved` e `payment.expired`.
- (−) Mais um serviço no compose, no CI, no gateway e no painel, e cinco tópicos novos.
- (−) Consistência eventual: entre o "aprovado" no Payments e o `Confirmed` no Orders passam alguns ms (ou mais,
  com o Kafka fora). O front consulta o pedido até o status mudar.
- (−) O estoque fica preso por até 30 min em pedidos não pagos.
