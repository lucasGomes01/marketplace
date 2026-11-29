# T-030b — Compradores, pedidos e envios de demo

- **Serviço:** Infra
- **Depende de:** T-030a
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-030. Depois do seed, as contas de comprador mostram "Meus pedidos" em todas as etapas e as Lojas mostram
"Pedidos a despachar" com envios em cada estado, inclusive um pedido recusado por falta de estoque, para os prints
dessas telas.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] 3–4 compradores de demo (domínio `.test`, senha do `demo/README.md`) com pedidos feitos pelo fluxo de verdade:
      carrinho → checkout → espera o pedido sair de `Pending` (até 60 s).
- [ ] Há pelo menos um envio parado em cada estado: `AwaitingPicking`, `Picked`, `Packed`, `Shipped` (avançados pelo
      vendedor) e `Delivered` (confirmado pelo comprador com "Recebi").
- [ ] Há pelo menos um pedido com itens de 2+ Lojas (vários envios no mesmo pedido).
- [ ] Há pelo menos um pedido `Rejected` com o motivo de estoque do Catalog, montado de forma determinística: produto
      com 1 unidade no carrinho de B, A compra a última unidade e espera `Confirmed`, então B finaliza.
- [ ] Os pedidos vêm de `orders[]` do `demo/catalogo.json` (comprador, itens por sku/quantidade, estado final de cada envio).
- [ ] Rodar de novo sem `--reset` não cria pedidos novos (comprador que já tem pedidos é pulado).
- [ ] `demo/README.md` diz qual conta mostra o quê (quem tem o recusado, envio em cada etapa).

## Testes esperados
- Unit: carregador monta os pedidos do plano a partir de `orders[]` (sku → produto, estado final por envio).
- Integração: depois do seed, por GETs no gateway: pedidos por status de cada comprador, envios por estado de cada
  vendedor, motivo do Rejected; segunda rodada sem pedidos novos.

## Fora de escopo
- Endereço, frete e pagamento (G1/G2), avaliações (F), datas no passado (H).

## Notas / decisões tomadas durante a tarefa
- Prior art: `waitForOrder` em `load/lib.js`; fluxo de envio em `e2e/tests/checkout.spec.ts`.
