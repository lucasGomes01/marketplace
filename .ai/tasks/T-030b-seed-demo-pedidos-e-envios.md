# T-030b — Compradores, pedidos e envios de demo

- **Serviço:** Infra
- **Depende de:** T-030a
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-030. Depois do seed, as contas de comprador mostram "Meus pedidos" em todas as etapas e as Lojas mostram
"Pedidos a despachar" com envios em cada estado, inclusive um pedido recusado por falta de estoque, para os prints
dessas telas.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] 3–4 compradores de demo (domínio `.test`, senha do `demo/README.md`) com pedidos feitos pelo fluxo de verdade:
      carrinho → checkout → espera o pedido sair de `Pending` (até 60 s).
- [x] Há pelo menos um envio parado em cada estado: `AwaitingPicking`, `Picked`, `Packed`, `Shipped` (avançados pelo
      vendedor) e `Delivered` (confirmado pelo comprador com "Recebi").
- [x] Há pelo menos um pedido com itens de 2+ Lojas (vários envios no mesmo pedido).
- [x] Há pelo menos um pedido `Rejected` com o motivo de estoque do Catalog, montado de forma determinística: produto
      com 1 unidade no carrinho de B, A compra a última unidade e espera `Confirmed`, então B finaliza.
- [x] Os pedidos vêm de `orders[]` do `demo/catalogo.json` (comprador, itens por sku/quantidade, estado final de cada envio).
- [x] Rodar de novo sem `--reset` não cria pedidos novos (desde a revisão da fase A: casa pedido a pedido, ver `demo/README.md`).
- [x] `demo/README.md` diz qual conta mostra o quê (quem tem o recusado, envio em cada etapa).

## Testes esperados
- Unit: carregador monta os pedidos do plano a partir de `orders[]` (sku → produto, estado final por envio).
- Integração: depois do seed, por GETs no gateway: pedidos por status de cada comprador, envios por estado de cada
  vendedor, motivo do Rejected; segunda rodada sem pedidos novos.

## Fora de escopo
- Endereço, frete e pagamento (G1/G2), avaliações (F), datas no passado (H).

## Notas / decisões tomadas durante a tarefa
- Prior art: `waitForOrder` em `load/lib.js`; fluxo de envio em `e2e/tests/checkout.spec.ts`.
- 2026-11-29: formato de `orders[]`: `{ id, buyer, items: [{sku, quantity}], shipments: { <slug da Loja>: <estado> } }`;
  o recusado é `{ id, buyer, items, rejectedBy: <id do pedido que leva a última unidade> }` (sem `shipments`).
  O carregador valida: comprador e sku existem, toda Loja do pedido tem estado (e só elas), e o recusado é de outro
  comprador e os pedidos confirmados esgotam exatamente o estoque do produto (senão não seria determinístico).
- Executor: pedidos confirmados na ordem do arquivo; antes do vencedor, o carrinho do perdedor recebe o produto; depois
  do `Confirmed` do vencedor, o perdedor finaliza e precisa sair `Rejected`. Carrinho é esvaziado antes de montar
  (sobra de execução interrompida). Envio avançado etapa a etapa até `Shipped`; `Delivered` = "Recebi" do comprador.
- Limitação: se o vencedor já foi feito e o perdedor não (execução interrompida exatamente entre os dois), o recusado
  não pode ser refeito sem `--reset` (o produto está esgotado e o carrinho recusa); o seed avisa com `!`.
- A resposta do pedido `Rejected` traz um envio por vendedor (o Orders cria na hora); o painel do vendedor só lista
  os de pedidos confirmados. O teste conta envios só nos confirmados.
- Novo produto `CBU-CF-PRIMALATTE` (estoque 1, Casa Bela), no fim de `products[]`: termina com estoque 0 (o "esgotado").
- O `seed-demo.sh` precisa rodar no bash do Git (no PowerShell, `bash` pode ser o do WSL, sem `node`): rodar o
  `npm run test:integration` pelo Git Bash.
