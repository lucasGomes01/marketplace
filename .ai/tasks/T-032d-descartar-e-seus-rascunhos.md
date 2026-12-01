# T-032d — Descartar Rascunho e "Seus rascunhos"

- **Serviço:** Catalog + Web
- **Depende de:** T-032b
- **Status:** todo
- **Triage:** ready-for-agent

## Objetivo
Parte da T-032. O Seller que fechou a aba no meio acha os seus Rascunhos na página de vender, e o que criou errado
pode ser descartado sem deixar Fotos esquecidas no armazenamento. Até a fase E, os campos não são editáveis.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] `GET /products/mine?status=draft` devolve só os Rascunhos do Seller autenticado (nunca os de outro Seller nem os
      Publicados). Sem token → 401.
- [ ] `DELETE /products/{id}` pelo dono de um Rascunho → 204. O produto some, e as Fotos dele somem do armazenamento.
- [ ] `DELETE` de um produto Publicado → 409; de produto de outro Seller → 404.
- [ ] Na página de vender, a lista "Seus rascunhos" mostra cada Rascunho (nome, Capa quando houver) com link para a
      tela de Fotos. Some quando não há Rascunho.
- [ ] Na tela de Fotos, "Descartar rascunho" pede confirmação e, confirmado, volta para a página de vender sem ele na lista.

## Testes esperados
- Integração: na API do Catalog, `mine` filtrando por dono e status; `DELETE` em Rascunho (objetos apagados no
  SeaweedFS), em Publicado (409) e de outro Seller (404).
- Web (Vitest + MSW): lista "Seus rascunhos" com e sem itens; descartar com confirmação e com cancelamento.

## Fora de escopo
- "Meus anúncios" completo (Publicados, pausar, editar, repor, duplicar): fase E. O `mine` é o embrião dele.

## Notas / decisões tomadas durante a tarefa
- O parâmetro `status` já nasce genérico para a fase E aceitar `published` e `paused` sem mudar o contrato.
