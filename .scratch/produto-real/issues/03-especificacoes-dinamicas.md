# 03 — Categorias em árvore e especificações dinâmicas

Type: grilling
Status: resolved
Blocked by: —

## Pergunta
O modelo de tabelas do mapa (Categories, AttributeDefinitions, AttributeOptions, CategoryAttributes,
ProductAttributeValues) está certo para o tamanho do projeto?

## A decidir
- Quem cadastra categorias/atributos: arquivo de semente versionado aplicado na subida (recomendado) ou tela de admin já.
- Profundidade da árvore (2 níveis bastam? ex.: Celulares › Smartphones).
- Quais categorias e atributos entram na primeira semente (sugestão: 8–10 categorias, 5–10 atributos cada).
- Filtros: só `Option`/`Boolean` com contagem no começo, faixa numérica depois?
- Busca sem acento: collation `Latin1_General_CI_AI` na coluna ou full-text do SQL Server.
- Como migrar os 14 códigos atuais e a ficha livre (vira "Outras especificações").

## Answer

Decidido com o humano em 2026-11-29 (grilling em duas rodadas). Virou **T-029** (backend) e **T-029b** (telas);
o porquê do modelo está no **ADR-006**. Termos novos no glossário: Departamento, Categoria, Atributo, Ficha técnica, Faceta.

1. **Cadastro:** semente versionada `catalog-seed/categories.json`, aplicada na subida do Catalog por upsert
   (`Slug`/`Code`). Nada é apagado: o que sai do arquivo vira `IsActive = false`. Tela de admin → ideia.
2. **Árvore:** 2 níveis, **Departamento › Categoria**. Produto só em Categoria (folha). `ParentId` continua na
   tabela para aprofundar depois sem migração. O produto passa a ter `CategoryId` (FK no próprio CatalogDb); o slug
   aparece só na URL e na resposta.
3. **Tabelas:** as 5 do mapa (EAV tipado). `Options` grava uma linha por opção em `ProductAttributeValues`
   (PK `ProductId, AttributeId, OptionId`); índices `(AttributeId, OptionId)` e `(AttributeId, NumberValue)`.
4. **Filtros v1:** só `Option`/`Options`/`Boolean`, com **contagem disjuntiva** (a contagem de um atributo ignora o
   filtro dele mesmo). URL `attr.<code>=a,b`: OU dentro do atributo, E entre atributos. Facetas de atributo só em
   Categoria; em Departamento só Marca, preço e condição. Faixa numérica → ideia.
5. **Marca:** continua coluna `Brand`, com faceta própria (`GROUP BY Brand`), sem lista fechada.
6. **Busca:** collation `Latin1_General_100_CI_AI` em `Name` e `Brand`. Sugestões ao digitar: fora.
7. **Migração:** os 14 códigos viram Departamentos; cada um ganha a Categoria "Outros" (`<dep>-outros`), para onde
   vão os produtos existentes. A ficha livre vira "Outras especificações", sem mudança de dado.
8. **Semente inicial:** os 14 Departamentos com 2–4 Categorias cada; atributos detalhados (5–10) só nas ~10
   Categorias usadas pela demo — lista exata acertada no ticket 06 (dados de demo).
9. **Evolução da semente:** atributo que vira obrigatório só é cobrado ao editar; opção desativada fica nos produtos
   antigos mas some do formulário e das facetas; ao trocar de Categoria, a API recusa (400) valores de atributos que
   a nova Categoria não tem, e o front limpa esses campos.
