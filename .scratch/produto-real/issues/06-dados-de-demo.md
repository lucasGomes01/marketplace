# 06 — Dados de demonstração

Type: task
Status: resolved
Blocked by: —

## Objetivo
Vitrine com cara de loja para os prints, sem misturar com os dados dos testes de carga.

## A decidir / fazer
- Banco (ou prefixo de nome) separado para o k6: hoje ele grava "Carga navegação …" no mesmo CatalogDb da vitrine.
- Comando `seed-demo` (idempotente): 5–6 lojas, ~80 produtos com fotos de licença livre (Unsplash/Pexels,
  com crédito guardado), pedidos em vários status.
- Onde ficam as fotos do seed (no repo, comprimidas, ou baixadas no seed) e o tamanho aceitável no git.
- Depois das fases C/D, o seed passa a usar upload e especificações dinâmicas.

## Answer

Decidido com o humano em 2026-11-29. Virou **T-030** (`.ai/tasks/T-030-dados-de-demo.md`).

- **Separação da carga = reset + seed.** Nada de banco ou stack separados para o k6: ele continua no mesmo compose.
  `seed-demo --reset` derruba os 4 bancos (UsersDb, CatalogDb, CartDb, OrdersDb), reinicia os apps (todos recriam o
  banco e o esquema na subida, o Orders inclusive) e semeia. O estado de demo fica a um comando de distância e os prints
  sempre partem dele. A carga suja a vitrine até o próximo reset, e isso é aceito.
- **Semente pela API, em Node.** Um script em `demo/` fala com o gateway como o front: cria lojas, produtos, carrinhos,
  checkout, separa/embala/envia/entrega. Os eventos e o outbox rodam de verdade (cópia da Loja no Catalog, avaliação
  liberada pelo Delivered). Nenhum SQL direto, exceto o `DROP DATABASE` do reset. Fica ao lado do `e2e/`, que depois tira os prints.
- **Fotos no repositório**, comprimidas: 1–3 por produto, ~1200 px WebP, ~10–15 MB no total, com `creditos.json`
  (autor, fonte, link, licença). Reprodutível e sem rede.
- **Construir já, no formato de C/D.** O arquivo de dados (`demo/catalogo.json`) já traz Departamento › Categoria e
  especificações tipadas. Até a fase C as fotos são servidas pela pasta pública do web; até a D o carregador converte
  para os 14 códigos e a ficha livre de hoje. Depois de C/D muda só o carregador; o arquivo de dados continua o mesmo.
- Fica como névoa: pedidos com datas espalhadas no passado para o painel do vendedor (fase H). Pela API, tudo nasce "agora".

> Do ticket 04: o seed das lojas precisa de nome de loja + slug, e as avaliações só podem existir para envios Delivered (gerar pedidos entregues antes das avaliações).

> Do ticket 03: ao montar a demo, fechar a lista das ~10 Categorias com atributos detalhados (5–10 cada) da semente `catalog-seed/categories.json` da T-029.

> Do ticket 05: depois da fase G, cada comprador da demo precisa de Endereço salvo (CEPs reais de regiões diferentes, para variar o Frete). Os pedidos pagos passam pelo Payments com `Payments:DeclineRate=0`; incluir alguns `AwaitingPayment` (Pix aberto), um `Cancelled` (prazo vencido) e uma Tentativa recusada, para os prints dessas telas.
