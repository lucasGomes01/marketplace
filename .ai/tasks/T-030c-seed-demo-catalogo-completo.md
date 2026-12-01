# T-030c — Catálogo completo de demo

- **Serviço:** Infra
- **Depende de:** T-030a
- **Status:** done
- **Triage:** ready-for-agent

## Objetivo
Parte da T-030. O `demo/catalogo.json` cresce para um catálogo que parece loja de verdade: 5–6 Lojas, ~80 produtos
reais em 8–10 Departamentos, com fichas consistentes e os selos da vitrine aparecendo. Pode andar em paralelo à T-030b.

## Critérios de aceite (cada um vira ao menos um teste)
- [x] Depois do seed, existem 5–6 Lojas e ~80 produtos em 8–10 Departamentos, e todo Departamento do menu tem produtos.
- [x] As ~10 Categorias e seus 5–10 Atributos (tipo, unidade, opções) ficam fechados aqui, no formato da semente
      `catalog-seed/categories.json` da T-029; toda especificação de produto usa um Atributo da sua Categoria (ou do
      Departamento) e uma opção existente.
- [x] Alguns produtos com frete grátis, alguns com preço "de" maior que o preço, ao menos um com estoque 0.
- [x] Teste de integridade sobre o arquivo real: sku único, toda Loja citada existe, todo Departamento com produtos,
      especificações válidas contra os Atributos.
- [x] A idempotência da T-030a continua valendo com o catálogo inteiro.

## Testes esperados
- Unit: integridade do `catalogo.json` (acima).
- Integração: contagens de Lojas/produtos/Departamentos pelo gateway.

## Fora de escopo
- Fotos (T-030d). Categorias de verdade na API (T-029): aqui só o arquivo de dados; o carregador ainda converte para os 14 códigos.

## Notas / decisões tomadas durante a tarefa
- Combinar a lista de Categorias com quem fizer a T-029 (lembrete do `issues/03`); se a T-029 já tiver a semente, usar a dela.
- 2026-11-29: a T-029 ainda não tinha semente, então a árvore ficou fechada aqui, em `catalogo.json`, no formato que a
  `catalog-seed/categories.json` deve copiar: `attributes` (código → nome, tipo, unidade, `group` = `GroupName`,
  `options` = labels das listas) e `departments[]` → `categories[]`, cada nó com `attributes: [{ code, required?, filterable? }]`
  (= `CategoryAttributes`; a Categoria herda os do Departamento). Só `Option`/`Options`/`Boolean` são `filterable`.
- 9 Departamentos (os 8 do menu + Beleza; slug = código atual) e 15 Categorias com 5–8 Atributos cada (herdados incluídos),
  48 Atributos no total. 6 Lojas, 79 produtos (os 6 da T-030a intactos; a cafeteira da T-030b só ganhou `tipo-cafeteira`, obrigatório da Categoria, e `pressao-bar`), 2 esgotados mais a cafeteira ao fim dos pedidos, frete grátis e preço "de" em ~metade.
- O carregador valida contra a árvore **quando `departments` existe** (Categoria do Departamento, Atributo da Categoria ou
  herdado, tipo do valor, opção existente, obrigatórios) — o mesmo que o `AttributeSchema` da T-029 vai cobrar.
- Código da opção na T-029: hoje o arquivo guarda só o label; o `Code` de `AttributeOptions` pode ser o slug do label.
- Fotos (T-030d): todo produto tem `photos: []` pronto; o carregador já converte para `/demo/fotos/<arquivo>`.
