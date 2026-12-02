# T-032b — Rascunho e Publicar

- **Serviço:** Catalog + Web + Infra
- **Depende de:** T-032a
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-032. Todo Product passa a nascer **Rascunho**, que só o dono vê. Ele só vai à venda quando é **Publicado**,
o que exige ao menos uma Foto e não tem volta. Os clientes que criam produtos (seed de demo, k6 e E2E) passam a
criar → enviar Foto → publicar no mesmo PR, porque sem isso ficam vermelhos.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] `POST /products` devolve o produto com `status: "Draft"`.
- [x] `POST /products/{id}/publish` pelo dono, com ≥ 1 Foto → 200 e `status: "Published"`; sem Foto → 422 (problem
      details); produto já Publicado → 409; quem não é o dono → 404.
- [x] `GET /products` (vitrine e busca) não lista Rascunho. `GET /products/{id}` de um Rascunho dá 404 para quem não é
      o dono, inclusive sem token, e 200 para o dono.
- [x] O Cart recusa adicionar um Rascunho, porque recebe o 404 do Catalog.
- [x] Um `order.placed` com item em Rascunho vira `stock.rejected`, sem reservar estoque.
- [x] Enviar Foto para um produto Publicado → 409. Mexer em Fotos só vale em Rascunho.
- [x] Na migração, os produtos que já existem recebem `Published`.
- [x] No web, salvar o formulário de anúncio leva a `/vender/{id}/fotos`, onde o Seller envia Fotos e clica em
      Publicar, que fica desligado sem Foto. Publicado, ele vai para a página do produto. O "Enviar foto" da T-032a
      sai da página do produto.
- [x] O seed de demo cria, sobe as Fotos de cada produto pelo fluxo real e publica. O `checkout.spec.ts` e o E2E de
      Fotos criam → Foto → publicam.
- [x] O cenário `compra` do k6 cria, sobe uma imagem pequena e publica no setup. Como roda dentro da rede do Docker,
      faz o PUT em `seaweedfs:8333` forçando o `Host` público da assinatura.

## Testes esperados
- Unit: `Product.Publish` (sem Foto falha, só de ida) e `AddPhoto` recusado fora de Rascunho, em `ProductTests`.
- Integração: na API do Catalog, criar → Rascunho; publicar (200/422/409/404); Rascunho fora da lista e com 404 para
  os outros; Foto em Publicado → 409. A reserva com Rascunho segue o fluxo do `StockReservationTests`. No Cart, item
  Rascunho recusado.
- Web (Vitest + MSW): formulário → tela de Fotos; Publicar desligado sem Foto; publicar leva ao produto.
- E2E e seed: verdes com o fluxo novo. k6: o cenário `compra` roda.

## Fora de escopo
- Limites, Foto repetida, remover, tornar Capa (T-032c). Descartar e "Seus rascunhos" (T-032d).
- Atributos obrigatórios ao publicar (T-029, que depende desta).
- `Paused`, editar campos, "Meus anúncios" (fase E).

## Notas / decisões tomadas durante a tarefa
- As invariantes "de venda" ficam em `Product.Publish(clock)`; a T-029 acrescenta os Atributos obrigatórios ali.
- k6, plano B se o `Host` forçado não passar na assinatura: reaproveitar uma Foto enviada por um passo no host antes
  do `docker run`. Registrar aqui qual dos dois ficou.
- Atualizar o `load/README.md` e o `demo/README.md` com o fluxo novo.
- 2026-12-02 (feito): **k6 ficou com o `Host` forçado** (não precisou do plano B). `load/lib.js createProduct` faz
  criar → Foto (`load/fixtures/foto.png`, PNG 600×600 de 1 KB) → publicar para **todos** os cenários (navegação,
  estresse e disputa leem o produto sem token e quebrariam com Rascunho). `compra` rodou verde (50 compradores, 0 erros,
  p95 até confirmar 3,6 s).
- Migração `DraftAndPublished`: coluna `Status` com default SQL `'Published'` só na migração (no modelo não há
  `HasDefaultValue`, porque `Draft` é o valor padrão do enum e o EF o omitiria do INSERT).
- Erros: publicar sem Foto → 422 `product.photo_required`; não-Rascunho → 409 `product.not_draft` (também para pedir
  URL de upload ou confirmar Foto num Publicado). Reserva com Rascunho → `stock.rejected` "Produto indisponível (não
  está à venda)".
- Web: o botão do formulário virou "Continuar para as fotos"; o campo de endereço de imagem fica até a T-032f. A tela
  `/vender/{id}/fotos` envia uma Foto por vez (várias de uma vez e erros por arquivo são da T-032c).
- Seed: Rascunho deixado por uma semente interrompida não aparece na busca e vira duplicata na próxima execução (sem
  `--reset`). A T-032d (`GET /products/mine`) pode fazer a semente retomar Rascunhos.
- Docs: `demo/README.md` perdeu a "Pendência" das 4 fotos da Casa Bela (todas já têm foto; sem foto a semente para).
