# T-029 — Categorias em árvore e especificações dinâmicas (backend)

- **Serviço:** Catalog + Gateway
- **Depende de:** T-028, T-032b
- **Status:** todo
- **Triage:** needs-triage

## Objetivo
Trocar os 14 códigos fixos e a ficha livre por uma árvore Departamento › Categoria cujos Atributos tipados validam o
anúncio e viram filtros da busca com contagem. Decisões em `.scratch/produto-real/issues/03` e no ADR-006.

## Critérios de aceite (cada um vira ao menos um teste)
- [ ] Dada a semente `catalog-seed/categories.json`, quando o Catalog sobe, então categorias, atributos e opções são
      gravados por upsert (`Slug`/`Code`); subir de novo não duplica; o que saiu do arquivo fica `IsActive = false`.
- [ ] `GET /categories` devolve a árvore de 2 níveis só com o que está ativo (cacheado no gateway como a vitrine).
- [ ] `GET /categories/{slug}/attributes` devolve os atributos da Categoria somados aos do Departamento, com tipo,
      unidade, obrigatoriedade, grupo e opções ativas.
- [ ] `POST /products` só aceita Categoria folha (Departamento → 400) e valida os valores contra o esquema:
      obrigatório ausente, tipo errado, opção inexistente/inativa e atributo de fora da Categoria → 400 com o campo.
- [ ] `PUT /products/{id}`: cobra os obrigatórios atuais; ao trocar de Categoria, valores de atributos que a nova
      não tem → 400. Produto antigo que não foi editado continua válido mesmo se um atributo virou obrigatório.
- [ ] `Options` grava uma linha por opção; a resposta do produto traz a ficha agrupada por `GroupName` + "Outras
      especificações" (a ficha livre de hoje) + o caminho Departamento › Categoria.
- [ ] `GET /products?category=<slug>&attr.<code>=a,b&attr.<code2>=c`: OU dentro do atributo, E entre atributos;
      `attr.*` só vale com Categoria folha.
- [ ] A resposta traz `facets` para atributos `Option`/`Options`/`Boolean` filtráveis, com contagem **disjuntiva**
      (a contagem de um atributo ignora o filtro dele mesmo), mais a faceta Marca (`Brand`). Em Departamento: só Marca.
- [ ] A busca acha "Eletrônico" digitando "eletronico" ou "ELETRÔNICO" (collation `Latin1_General_100_CI_AI` em
      `Name` e `Brand`).
- [ ] Migração: os 14 códigos viram Departamentos com a Categoria `<dep>-outros`; todo produto existente vai para ela
      com `CategoryId`; a ficha livre é preservada.

## Testes esperados
- Unit: `AttributeSchema` (obrigatório, tipos, opções, herança, troca de Categoria); aplicação idempotente da semente.
- Integração (Testcontainers SQL Server): migração com dados antigos, filtros OU/E, contagem disjuntiva, busca sem acento.

## Fora de escopo
- Telas (T-029b) e anúncio em etapas / Meus anúncios (fase E).
- Filtro por faixa numérica, tela de admin, variações com estoque próprio, sugestões ao digitar.
- A lista final de Categorias com atributos detalhados: acertada com os dados de demo (`issues/06`).

## Notas / decisões tomadas durante a tarefa
- 2026-12-01 (fase C, T-032): os Atributos obrigatórios da Categoria são conferidos em `Product.Publish` (o produto nasce Rascunho), não no `Create`. Ver `.scratch/produto-real/issues/02` seção "Fase C".
- ...
